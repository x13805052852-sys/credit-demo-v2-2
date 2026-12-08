import base64
import tempfile
import unittest
from pathlib import Path
import workflow as w

class PreloanTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.old=w.DATA;w.DATA=Path(self.tmp.name);(w.DATA/'attachments').mkdir()
    def tearDown(self):w.DATA=self.old;self.tmp.cleanup()
    def confirmed(self,complete=False):
        p=w.DEFAULT.copy();p['consent']=True;w.update_profile({'profile':p})
        if complete:
            for cat in ['identity','bank','income','purpose']:
                d=w.upload(dict(name=cat+'.txt',category=cat,content=base64.b64encode('客户姓名：陈晨'.encode()).decode()))
                w.review({'id':d['documents'][-1]['id'],'resolutions':{}})
        list(w.analyse());w.select({'code':'DEMO-SALARY'});return w.submit({'acknowledged':True})
    def test_missing_material_blocks_handoff(self):
        with self.assertRaises(ValueError):w.qualify({})
        self.confirmed();d=w.qualify({});self.assertEqual(d['qualification']['status'],'待补充')
        self.assertEqual(len(d['qualification']['pending']),4)
        with self.assertRaises(ValueError):w.handoff({'acknowledged':True})
    def test_confirmation_atomic_and_idempotent(self):
        self.confirmed(True);d=w.qualify({});self.assertEqual(d['qualification']['status'],'待确认')
        with self.assertRaises(ValueError):w.handoff({'acknowledged':False})
        d=w.handoff({'acknowledged':True});self.assertEqual(w.handoff({})['handoff'],d['handoff'])
        self.assertEqual(w.qualify({})['handoff'],d['handoff'])
        with w.db() as con:apps=w.load(con,'legacy','state')['applications']
        self.assertEqual(len(apps),1);self.assertEqual(apps[0]['qualification_work_order'],d['ticket']['name'])
        self.assertEqual(apps[0]['annual_income'],d['profile']['annual_income'])
        w.reopen({});self.assertIsNone(w.state()['qualification']);self.assertIsNone(w.state()['handoff'])
        with self.assertRaises(ValueError):w.handoff({'acknowledged':True})
        self.assertEqual(w.ticket(d['ticket']['name'])['status'],'资格核验完成')
    def test_lead_validation_and_persistence(self):
        with self.assertRaises(ValueError):w.save_lead({'customer_name':'陈晨'})
        d=w.save_lead({'customer_name':'陈晨','phone':'13900001001','source':'网点到访','need':'装修'})
        with w.db() as con:self.assertEqual(w.load(con,'legacy','state')['leads'][0]['name'],d['lead']['name'])

    def test_supplement_reopen_reconfirm_and_complete(self):
        original=self.confirmed()['ticket']['name']
        self.assertEqual(w.qualify({})['qualification']['status'],'待补充')
        w.reopen({})
        for cat in ['identity','bank','income','purpose']:
            d=w.upload(dict(name=cat+'.txt',category=cat,content=base64.b64encode('客户姓名：陈晨'.encode()).decode()))
            w.review({'id':d['documents'][-1]['id'],'resolutions':{}})
        list(w.analyse());w.select({'code':'DEMO-SALARY'})
        updated=w.submit({'acknowledged':True})
        self.assertNotEqual(updated['ticket']['name'],original)
        self.assertEqual(w.ticket(original)['name'],original)
        self.assertEqual(w.qualify({})['qualification']['status'],'待确认')
        self.assertTrue(w.handoff({'acknowledged':True})['handoff']['application'])

if __name__=='__main__':unittest.main()
