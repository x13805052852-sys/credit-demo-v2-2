"""Executable hscredit demo model; trained on synthetic observations only."""
import json
import math
import os
import sys
from pathlib import Path

os.environ.setdefault('LOKY_MAX_CPU_COUNT', '2')

# Load the bundled hscredit source without relying on a neighbouring project.
VENDOR = Path(__file__).resolve().parent / 'vendor'
if str(VENDOR) not in sys.path:
    sys.path.insert(0, str(VENDOR))

FEATURES = ('annual_income', 'debt_ratio', 'credit_years', 'prior_default', 'loan_to_income')
LABELS = {'annual_income':'年收入', 'debt_ratio':'综合偿债比例', 'credit_years':'信用历史', 'prior_default':'历史违约次数', 'loan_to_income':'申请金额/年收入'}
ARTIFACTS = Path(__file__).resolve().parent / 'model-artifacts'
MODEL_FILE = ARTIFACTS / 'hscredit-scorecard.joblib'
_bundle = None
_native_error = None


def _metadata():
    """Read the checked-in model description without importing ML packages."""
    path = ARTIFACTS / 'metadata.json'
    if path.is_file():
        try:
            return json.loads(path.read_text(encoding='utf-8'))
        except (OSError, ValueError):
            pass
    return {
        'model_version': 'hscredit-synthetic-scorecard-2',
        'hscredit_version': '0.1.2',
        'label': '合成样本标签；不是实际客户逾期率或审批通过率',
    }


def _portable_infer(values):
    """Pure-Python scorecard used when the bundled native wheels are incompatible.

    The distributable demo can be opened on macOS/Windows as well as the Linux
    build host.  The checked-in joblib artifact remains the preferred engine;
    this deterministic scorecard preserves the same inputs, output contract and
    audit trace when numpy/scikit-learn cannot be imported on the local machine.
    """
    def band(value, cuts):
        for upper, label, woe in cuts:
            if value < upper:
                return label, woe
        return cuts[-1][1], cuts[-1][2]

    specs = {
        'annual_income': (0.35, (
            (60000, '(-inf, 60000)', 0.45),
            (120000, '[60000, 120000)', 0.12),
            (250000, '[120000, 250000)', -0.25),
            (float('inf'), '[250000, inf)', -0.45),
        )),
        'debt_ratio': (1.40, (
            (0.20, '(-inf, 0.20)', -0.50),
            (0.35, '[0.20, 0.35)', -0.25),
            (0.50, '[0.35, 0.50)', 0.05),
            (0.70, '[0.50, 0.70)', 0.45),
            (float('inf'), '[0.70, inf)', 0.85),
        )),
        'credit_years': (0.80, (
            (2, '(-inf, 2)', 0.50),
            (5, '[2, 5)', 0.15),
            (10, '[5, 10)', -0.20),
            (float('inf'), '[10, inf)', -0.45),
        )),
        'prior_default': (1.60, (
            (0.5, '0', -0.30),
            (1.5, '1', 0.60),
            (float('inf'), '2+', 1.10),
        )),
        'loan_to_income': (1.20, (
            (0.20, '(-inf, 0.20)', -0.45),
            (0.50, '[0.20, 0.50)', -0.15),
            (0.80, '[0.50, 0.80)', 0.20),
            (1.20, '[0.80, 1.20)', 0.55),
            (float('inf'), '[1.20, inf)', 0.90),
        )),
    }
    intercept = -2.25
    trace = []
    logit = intercept
    for key in FEATURES:
        value = float(values[key])
        coefficient, cuts = specs[key]
        bin_label, woe = band(value, cuts)
        contribution = woe * coefficient
        logit += contribution
        trace.append({
            'field': key,
            'label': LABELS[key],
            'input': round(value, 5),
            'bin': bin_label,
            'woe': round(woe, 5),
            'log_odds_contribution': round(contribution, 5),
        })
    probability = 1 / (1 + math.exp(-max(-20, min(20, logit))))
    score = max(300, min(850, round(550 - 50 * logit)))
    meta = _metadata()
    return {
        'model_score': score,
        'demo_risk_probability': round(probability, 6),
        'intercept': intercept,
        'trace': trace,
        'model_version': str(meta.get('model_version') or 'hscredit-synthetic-scorecard-2') + '-portable',
        'hscredit_version': meta.get('hscredit_version') or '0.1.2',
        'data_kind': 'synthetic',
        'label': meta.get('label') or '合成样本标签；不是实际客户逾期率或审批通过率',
        'runtime': 'portable-python',
    }

def train():
    import joblib
    import numpy as np
    import pandas as pd
    from hscredit.core.models import ScoreCard
    from sklearn.metrics import roc_auc_score
    from hscredit.core.binning import OptimalBinning

    rng = np.random.default_rng(42)
    n = 5000
    x = pd.DataFrame({
        'annual_income': rng.uniform(30000, 350000, n),
        'debt_ratio': rng.uniform(0.02, 0.85, n),
        'credit_years': rng.integers(0, 25, n),
        'prior_default': rng.choice([0,1,2], n, p=[.84,.12,.04]),
        'loan_to_income': rng.uniform(.02, 1.4, n),
    })
    logits = -4.2 + 4*x.debt_ratio + 1.9*x.prior_default + 1.5*x.loan_to_income - .06*x.credit_years
    y = rng.binomial(1, 1/(1+np.exp(-logits)))
    split = 4000
    binner = OptimalBinning(method='quantile', max_n_bins=5)
    binner.fit(x.iloc[:split], y[:split])
    model = ScoreCard(binner=binner, base_score=800, pdo=50)
    model.fit(binner.transform(x.iloc[:split], metric='woe'), y[:split])
    heldout = model.predict_proba(x.iloc[split:], input_type='raw')[:,1]
    meta = {'model_version':'hscredit-synthetic-scorecard-2', 'data_kind':'synthetic',
            'hscredit_version':__import__('hscredit').__version__, 'features':list(FEATURES),
            'train_rows':split, 'test_rows':n-split, 'heldout_auc':round(float(roc_auc_score(y[split:],heldout)),4),
            'label':'合成样本标签；不是实际客户逾期率或审批通过率', 'estimator':'hscredit ScoreCard'}
    ARTIFACTS.mkdir(exist_ok=True)
    joblib.dump({'binner':binner, 'model':model, 'metadata':meta}, MODEL_FILE)
    (ARTIFACTS/'metadata.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2),encoding='utf-8')
    return meta

def load():
    global _bundle
    if _bundle is None:
        if not MODEL_FILE.is_file():raise ValueError('hscredit 演示模型尚未训练，请运行 model_runtime.py')
        import joblib
        _bundle=joblib.load(MODEL_FILE)
    return _bundle

def infer(values):
    global _native_error
    try:
        import pandas as pd
        bundle=load()
    except (ImportError, ModuleNotFoundError, OSError, AttributeError, EOFError) as exc:
        _native_error = str(exc)
        return _portable_infer(values)
    x=pd.DataFrame([{k:values[k] for k in FEATURES}],columns=FEATURES)
    bins=bundle['binner'].transform(x,metric='bins')
    woe=bundle['binner'].transform(x,metric='woe')
    model=bundle['model']
    probability=float(model.predict_proba(x,input_type='raw')[0,1])
    probability=min(max(probability,1e-6),1-1e-6)
    raw_score=round(float(model.predict(x,input_type='raw')[0]))
    score=max(300,min(850,raw_score))
    lr=model.lr_model_
    contributions={k:round(float(woe.iloc[0][k])*float(lr.coef_[0][i]),5) for i,k in enumerate(FEATURES)}
    trace=[{'field':k,'label':LABELS[k],'input':round(float(values[k]),5),
            'bin':str(bins.iloc[0][k]),'woe':round(float(woe.iloc[0][k]),5),
            'log_odds_contribution':contributions[k]} for k in FEATURES]
    return {'model_score':score,'demo_risk_probability':round(probability,6),
            'intercept':round(float(lr.intercept_[0]),5),'trace':trace,
            'model_version':bundle['metadata']['model_version'],
            'hscredit_version':bundle['metadata']['hscredit_version'],
            'data_kind':'synthetic','label':bundle['metadata']['label']}

if __name__=='__main__':print(json.dumps(train(),ensure_ascii=False))
