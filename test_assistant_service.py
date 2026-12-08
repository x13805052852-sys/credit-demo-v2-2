import unittest
from unittest.mock import patch

import assistant_service
import assistant_runtime
import module_catalog
import workflow


class AssistantServiceTests(unittest.TestCase):
    def test_selling_directory_uses_current_credit_marketing_workspace(self):
        result = assistant_runtime.answer({
            'question': 'selling所关联的界面有哪些？', 'current_route': '/app/home',
        })
        self.assertEqual('local', result['mode'])
        self.assertIn('销售工作区', result['answer'])
        self.assertIn('客户机会池', '\n'.join(result['steps']))
        self.assertNotIn('Sales Order', result['answer'] + '\n'.join(result['steps']))
        self.assertIn('/app/sales-analytics', [link['href'] for link in result['links']])

    def test_module_question_uses_current_workspace_and_page_navigation(self):
        current = assistant_service.answer({'question': '这个模块有哪些页面？',
                                            'current_route': '/app/selling'})
        self.assertIn('销售工作区', current['answer'])
        target = assistant_service.answer({'question': 'Sales Order 在哪里打开？',
                                           'current_route': '/app/home'})
        self.assertEqual('/app/sales-order', target['links'][0]['href'])

    def test_selling_data_question_describes_current_marketing_data(self):
        result = assistant_service.answer({'question': 'selling页面关联了哪些数据？',
                                           'current_route': '/app/home'})
        self.assertIn('销售工作区', result['answer'])
        self.assertIn('客户机会', result['answer'] + '\n'.join(result['steps']))
        self.assertIn('/app/selling', [link['href'] for link in result['links']])

    def test_new_workspace_page_guides_are_synchronized(self):
        cases = (
            ('/app/projects', '这个页面怎么操作？', '搜索框下方'),
            ('/app/support', '客户满意度和投诉记录怎么看？', '投诉客户'),
            ('/app/crm', '客户关系语义本体怎么查看？', '自然人'),
            ('/app/stock', '押品怎么管理？', '准入核验'),
            ('/app/loans', '信贷产品怎么新增和匹配客户？', '先选择客户'),
            ('/app/selling', '这个页面怎么操作？', '客户机会'),
        )
        for route, question, expected in cases:
            with self.subTest(route=route):
                result = assistant_runtime.answer({'question': question, 'current_route': route})
                self.assertEqual('local', result['mode'])
                self.assertIn(expected, result['answer'] + '\n'.join(result['steps']))

    def test_lead_knowledge_base_question_does_not_answer_lead_entry_instead(self):
        result = assistant_service.answer({'question': '营销线索所关联的知识库在哪里？',
                                           'current_route': '/app/home'})
        self.assertIn('没有接入单独的营销线索知识库', result['answer'])
        self.assertEqual('/app/lead/view/list', result['links'][0]['href'])

    def test_product_answer_uses_current_rules(self):
        result = assistant_service.answer({
            'question': '目前有多少贷款产品？有哪些？',
            'current_route': '/app/repayment-management',
        })
        self.assertIn(f'{len(workflow.RULES)} 款', result['answer'])
        for rule in workflow.RULES:
            self.assertIn(rule['name'], result['answer'])
        self.assertEqual(len(workflow.RULES), len(result['steps']))

    def test_new_customer_answer_does_not_claim_multi_case_creation(self):
        result = assistant_service.answer({
            'question': '怎么建立一个全新的贷前用户？',
            'current_route': '/app/home',
        })
        self.assertIn('尚不能新建多名客户各自独立的工作单', result['answer'])
        self.assertEqual('/app/preloan-lead', result['links'][0]['href'])

    def test_current_route_changes_answer(self):
        question = '这个页面怎么操作？'
        preloan = assistant_service.answer({'question': question,
                                            'current_route': '/app/preloan-application'})
        postloan = assistant_service.answer({'question': question,
                                             'current_route': '/app/repayment-management'})
        self.assertIn('客户资料与贷款申请', preloan['answer'])
        self.assertIn('还款与周期分析', postloan['answer'])
        self.assertNotEqual(preloan['steps'], postloan['steps'])

    def test_submitted_lead_page_does_not_offer_save_action(self):
        with patch.object(workflow, 'current', return_value={'ticket': {'name': 'QUAL-1'}}):
            result = assistant_service.answer({'question': '这个页面怎么操作？',
                                               'current_route': '/app/preloan-lead'})
        self.assertIn('只读', result['answer'])
        self.assertNotIn('保存线索', ''.join(result['steps']))

    def test_uncovered_question_does_not_invent_an_answer(self):
        result = assistant_service.answer({'question': '未来三年的审批通过率是多少？',
                                           'current_route': '/app/home'})
        self.assertIn('当前 Demo', result['answer'])
        self.assertIn('客户支持', result['answer'])

    def test_current_demo_data_questions_have_grounded_answers(self):
        cases = (
            ('帮我查询目前有哪些项目', '信贷项目实时概况'),
            ('目前有哪些逾期待办', '项目待办实时清单'),
            ('哪个渠道效果最好', '营销渠道实时表现'),
            ('累计放款是多少', '财务实时概况'),
            ('哪些贷款逾期了', '逾期资产实时清单'),
            ('目前有哪些投诉', '客户投诉实时清单'),
            ('哪些工单快超时了', 'SLA 风险工单'),
            ('陈晨和哪些主体有关联', '陈晨稳薪信用贷案例关系查询'),
            ('稳薪信用贷的准入规则', '稳薪信用贷产品规则'),
            ('哪个产品适合陈晨', '陈晨产品匹配'),
            ('系统运行情况', '系统实时概况'),
        )
        for question, topic in cases:
            with self.subTest(question=question):
                response = assistant_runtime.answer({'question': question, 'current_route': '/app/home'})
                self.assertEqual(topic, response['topic'])
                self.assertEqual('local', response['mode'])
                self.assertTrue(response['steps'])

    def test_short_follow_up_uses_previous_business_question(self):
        response = assistant_runtime.answer({
            'question': '有吗', 'previous_question': '帮我查看陈晨的押品管理',
            'current_route': '/app/home',
        })
        self.assertEqual('陈晨押品管理', response['topic'])
        self.assertIn('陈晨当前', response['answer'])


if __name__ == '__main__':
    unittest.main()
