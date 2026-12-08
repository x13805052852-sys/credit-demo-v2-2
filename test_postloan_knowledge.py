"""Source and review boundaries for the local post-loan knowledge workflow."""
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path

import midloan
import postloan
import postloan_knowledge as knowledge
import workflow as w


class KnowledgeTest(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.previous_data = w.DATA
        w.DATA = Path(self.temporary.name)
        midloan.put({
            'application': 'APP-KNOWLEDGE',
            'terms': {'amount': 200},
            'score': {'total': 82, 'model_score': 726, 'model_version': 'DEMO-1', 'revision': 3},
            'decision': {'outcome': '通过', 'reason': '本案已记录的准入条件满足', 'revision': 3},
            'loan': {
                'name': 'LOAN-KNOWLEDGE', 'status': '已放款',
                'time': '2026-01-31T10:00:00', 'application': 'APP-KNOWLEDGE',
                'customer': '测试客户', 'product': '测试贷款',
                'amount': 200, 'months': 2, 'rate': 8.8,
                'schedule': [
                    {'period': 1, 'principal': 100, 'interest': 10, 'payment': 110, 'balance': 100},
                    {'period': 2, 'principal': 100, 'interest': 5, 'payment': 105, 'balance': 0},
                ],
            },
        })

    def tearDown(self):
        w.DATA = self.previous_data
        self.temporary.cleanup()

    def view(self):
        return postloan.state()

    def entry(self, source_id):
        return next(e for e in knowledge.state(self.view())['entries']
                    if e['source_id'] == source_id)

    def approve(self, source_id):
        return knowledge.review(self.view(), {
            'source_id': source_id, 'action': 'approve', 'reviewer': '贷后复核员',
        })

    def ask(self, question):
        return knowledge.ask(self.view(), {'question': question})

    def test_case_facts_need_review_while_documented_rules_answer(self):
        state = knowledge.state(self.view())
        self.assertGreater(state['candidate_count'], 0)
        self.assertEqual(self.entry('upstream:loan')['status'], knowledge.PENDING)
        self.assertFalse(self.ask('当前贷款的客户和产品是什么')['supported'])
        rule = self.ask('还款到期日如何计算？')
        self.assertTrue(rule['supported'])
        self.assertEqual(rule['answer_type'], '系统计算规则')
        self.assertEqual(rule['citations'][0]['source_id'], 'rule:due-date')
        self.assertIn('月末', rule['answer'])
        self.assertFalse(self.ask('本案 AUC 是多少')['supported'])
        self.assertEqual(self.ask('本案 AUC 是多少')['citations'], [])

    def test_reviewed_upstream_record_answers_with_exact_citation(self):
        self.assertEqual(self.entry('upstream:application')['source_ref'], 'source.application')
        self.approve('upstream:loan')
        result = self.ask('当前贷款的客户和产品是什么')
        self.assertTrue(result['supported'])
        self.assertIn('测试客户', result['answer'])
        self.assertIn('测试贷款', result['answer'])
        self.assertEqual(result['citations'][0]['source_ref'], 'source.loan')
        self.assertEqual(result['answer_type'], '人工核准记录')
        self.assertFalse(self.ask('贷中审批结果是什么')['supported'])
        self.approve('upstream:decision')
        decision = self.ask('贷中审批结果是什么')
        self.assertIn('通过', decision['answer'])
        self.assertIn('本案已记录的准入条件满足', decision['answer'])
        self.assertEqual(decision['citations'][0]['source_id'], 'upstream:decision')
        self.approve('upstream:score')
        score = self.ask('本案评分是多少')
        self.assertIn('726/850', score['answer'])
        self.assertNotIn('AUC', score['answer'])

    def test_whole_number_loan_term_has_no_decimal_suffix(self):
        view = self.view()
        view['source']['loan']['months'] = 24.0
        entry = next(e for e in knowledge.state(view)['entries']
                     if e['source_id'] == 'upstream:loan')
        self.assertIn('期限：24 个月', entry['answer'])
        self.assertNotIn('24.0 个月', entry['answer'])

    def test_approved_edit_and_retire_are_versioned_and_persistent(self):
        self.approve('upstream:loan')
        before = self.entry('upstream:loan')
        edited = knowledge.review(self.view(), {
            'source_id': 'upstream:loan', 'action': 'edit',
            'reviewer': '复核员甲', 'reason': '补充表述',
            'answer': before['answer'] + ' 已人工核对。',
        })
        entry = next(e for e in edited['entries'] if e['source_id'] == 'upstream:loan')
        self.assertEqual(entry['version'], before['version'] + 1)
        self.assertEqual(entry['audit'][-1]['action'], 'edit')
        self.assertIn('已人工核对', self.ask('贷款产品是什么')['answer'])
        self.assertEqual(self.entry('upstream:loan')['version'], entry['version'])
        retired = knowledge.review(self.view(), {
            'source_id': 'upstream:loan', 'action': 'retire',
            'reviewer': '复核员乙', 'reason': '停止使用该表述',
        })
        last = next(e for e in retired['entries'] if e['source_id'] == 'upstream:loan')
        self.assertEqual(last['status'], knowledge.RETIRED)
        self.assertEqual(last['version'], entry['version'] + 1)
        self.assertFalse(self.ask('贷款产品是什么')['supported'])
        self.assertEqual(self.entry('upstream:loan')['audit'][-1]['reviewer'], '复核员乙')

    def test_receipt_change_invalidates_approved_summary(self):
        postloan.act('repayment', {
            'period': 1, 'amount': 30, 'received_at': '2026-02-28',
            'channel': '柜面', 'reference': 'TX-1',
        })
        self.approve('payments:summary')
        first = self.ask('累计还款多少')
        self.assertTrue(first['supported'])
        self.assertIn('30.00', first['answer'])
        postloan.act('repayment', {
            'period': 1, 'amount': 80, 'received_at': '2026-03-01',
            'channel': '柜面', 'reference': 'TX-2',
        })
        self.assertFalse(self.ask('累计还款多少')['supported'])
        changed = self.entry('payments:summary')
        self.assertEqual(changed['status'], knowledge.PENDING)
        self.assertEqual(changed['audit'][-1]['action'], '来源更新')
        self.approve('payments:summary')
        second = self.ask('累计还款多少')
        self.assertIn('110.00', second['answer'])
        self.assertEqual(second['citations'][0]['source_refs'],
                         ['case.receipts[0]', 'case.receipts[1]'])

    def test_one_receipt_split_across_periods_is_one_transaction(self):
        postloan.act('repayment', {
            'allocation': 'oldest', 'amount': 200,
            'received_at': '2026-03-31', 'channel': '柜面',
            'operator': '经办员', 'reference': 'TX-GROUPED',
        })
        view = self.view()
        self.assertEqual(len(view['case']['receipts']), 1)
        self.assertEqual(len(view['case']['payments']), 2)
        self.approve('payments:summary')
        answer = self.ask('累计实收多少')
        self.assertIn('1 笔交易流水', answer['answer'])
        self.assertIn('2 条期次记录', answer['answer'])
        self.assertEqual(answer['citations'][0]['source_ref'], 'case.receipts[*]')
        self.assertEqual(answer['citations'][0]['source_refs'], ['case.receipts[0]'])
        receipt_id = next(e['source_id'] for e in knowledge.state(view)['entries']
                          if e['source_id'].startswith('receipt:'))
        self.approve(receipt_id)
        detail = self.ask('TX-GROUPED 这笔流水的详情')
        self.assertTrue(detail['supported'])
        self.assertIn('分配期次 1、2', detail['answer'])

    def test_stale_assessment_cannot_be_approved(self):
        postloan.act('assess', {'as_of': '2026-03-10', 'grace_days': 0})
        self.approve('assessment:latest')
        self.assertTrue(self.ask('当前逾期多少天')['supported'])
        postloan.act('repayment', {
            'period': 1, 'amount': 110, 'received_at': '2026-03-10',
            'channel': '柜面', 'reference': 'TX-3',
        })
        self.assertFalse(self.ask('当前逾期多少天')['supported'])
        stale = self.entry('assessment:latest')
        self.assertFalse(stale['source_valid'])
        with self.assertRaisesRegex(ValueError, '重新计算逾期'):
            self.approve('assessment:latest')
        postloan.act('assess', {'as_of': '2026-03-10', 'grace_days': 0})
        self.assertEqual(self.entry('assessment:latest')['status'], knowledge.PENDING)

    def test_review_input_is_bounded_and_plain_text(self):
        with self.assertRaisesRegex(ValueError, '审核人'):
            knowledge.review(self.view(), {'source_id': 'upstream:loan', 'action': 'approve'})
        with self.assertRaisesRegex(ValueError, '审核说明'):
            knowledge.review(self.view(), {
                'source_id': 'upstream:loan', 'action': 'approve',
                'reviewer': '复核员', 'answer': '自行改写',
            })
        self.approve('upstream:loan')
        updated = knowledge.review(self.view(), {
            'source_id': 'upstream:loan', 'action': 'edit', 'reviewer': '复核员',
            'reason': '规范显示', 'question': '<b>贷款信息</b>',
        })
        value = next(e for e in updated['entries'] if e['source_id'] == 'upstream:loan')
        self.assertNotIn('<', value['question'])
        with self.assertRaisesRegex(ValueError, '不能超过 300 字'):
            knowledge.ask(self.view(), {'question': '贷' * 301})

    def test_branch_and_feedback_records_require_review_and_current_assessment(self):
        postloan.act('assess', {'as_of': '2026-02-01', 'grace_days': 0})
        postloan.act('normal-review', {
            'checks': {'contact_valid': True}, 'contact_result': '已联系',
            'next_review_date': (date.today() + timedelta(days=7)).isoformat(),
            'note': '已核对联系方式',
        })
        self.assertFalse(self.ask('最近一次正常贷后检查结果')['supported'])
        self.approve('normal-review:latest')
        self.assertIn('已核对联系方式', self.ask('最近一次贷后检查结果')['answer'])
        postloan.act('assess', {'as_of': '2026-03-10', 'grace_days': 0})
        self.assertFalse(self.ask('最近一次贷后检查结果')['supported'])
        self.assertFalse(self.entry('normal-review:latest')['source_valid'])

        postloan.act('strategy', {
            'ability': '暂时困难', 'willingness': '一般',
            'contact_status': '联系方式有效', 'owner': '贷后经理',
        })
        self.approve('strategy:latest')
        strategy = self.ask('最近催收策略是什么')
        self.assertTrue(strategy['supported'])
        self.assertEqual(strategy['citations'][0]['source_ref'], 'case.strategies[0]')
        draft = postloan.act('contact-draft', {
            'channel': '电话', 'scene': '首次逾期提醒', 'operator': '贷后经理',
        })['case']['contact_drafts'][-1]
        postloan.act('contact', {
            'draft_id': draft['id'], 'acknowledged': True,
            'channel': '电话', 'scene': '首次逾期提醒', 'opening': '您好',
            'message': '请核对还款计划', 'result': '已联系，需继续沟通',
        })
        self.approve('contact:latest')
        self.assertIn('已联系，需继续沟通', self.ask('最近一次客户联系结果')['answer'])
        postloan.act('disposal', {
            'ability': '暂时困难', 'willingness': '一般',
            'estimated_recovery': 120, 'choice': '持续催收', 'note': '继续观察',
        })
        self.approve('disposal:latest')
        self.assertIn('继续观察', self.ask('最近一次处置建议')['answer'])
        postloan.act('repayment', {
            'period': 1, 'amount': 110, 'received_at': '2026-03-10',
            'channel': '柜面', 'reference': 'TX-BRANCH',
        })
        self.assertFalse(self.ask('最近催收策略是什么')['supported'])
        self.assertFalse(self.ask('最近一次处置建议')['supported'])

    def test_closure_fact_remains_and_retired_evaluation_is_not_exposed(self):
        self.approve('closure:status')
        self.assertIn('尚无结清确认', self.ask('这笔贷款结清了吗')['answer'])
        postloan.act('repayment', {
            'period': 1, 'amount': 110, 'received_at': '2026-02-28',
            'channel': '柜面', 'reference': 'TX-CLOSE-1',
        })
        postloan.act('repayment', {
            'period': 2, 'amount': 105, 'received_at': '2026-03-31',
            'channel': '柜面', 'reference': 'TX-CLOSE-2',
        })
        postloan.act('closure', {'as_of': '2026-04-01', 'note': '已核对入账'})
        self.assertFalse(self.ask('这笔贷款结清了吗')['supported'])
        self.approve('closure:status')
        self.assertIn('2026-04-01', self.ask('这笔贷款结清了吗')['answer'])
        postloan.act('evaluation', {
            'window': '全周期', 'note': '按期履约',
            'proposed_adjustment': '积累独立验证样本',
        })
        self.assertFalse(self.ask('模型评估建议是什么')['supported'])
        self.assertNotIn('evaluation:latest',
                         {entry['source_id'] for entry in knowledge.state(self.view())['entries']})
        with self.assertRaisesRegex(ValueError, '来源编号不存在'):
            self.approve('evaluation:latest')


if __name__ == '__main__':
    unittest.main()
