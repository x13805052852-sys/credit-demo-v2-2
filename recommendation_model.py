"""Offline product-fit model trained on synthetic preference examples only.

This is a ranking aid after hard eligibility checks, not a credit decision.
Run this file to regenerate the checked-in model artifact.
"""
import json
import math
from pathlib import Path

ARTIFACT_DIR = Path(__file__).resolve().parent / 'model-artifacts'
MODEL_FILE = ARTIFACT_DIR / 'product-fit.joblib'
VERSION = 'preloan-product-fit-synthetic-1'
FEATURES = ('demand', 'income_headroom', 'repayment_headroom',
            'document_coverage', 'relative_rate')
LABELS = ('需求匹配', '收入余量', '偿债余量', '资料覆盖', '参考利率')
_bundle = None


def train():
    import joblib
    import numpy as np
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler

    rng = np.random.default_rng(20261005)
    x = rng.uniform(0, 1, (6000, len(FEATURES)))
    # Synthetic preference labels. No real customer or bank decision data is used.
    latent = (-2.4 + 1.1*x[:, 0] + .85*x[:, 1] + 1.25*x[:, 2]
              + .45*x[:, 3] + .6*x[:, 4])
    probability = 1 / (1 + np.exp(-latent))
    y = rng.binomial(1, probability)
    split = 4800
    estimator = make_pipeline(StandardScaler(), LogisticRegression(max_iter=500))
    estimator.fit(x[:split], y[:split])
    auc = roc_auc_score(y[split:], estimator.predict_proba(x[split:])[:, 1])
    metadata = dict(version=VERSION, data_kind='synthetic', train_rows=split,
                    test_rows=len(x)-split, heldout_auc=round(float(auc), 4),
                    label='合成偏好样本；不是实际客户选择率或审批通过率',
                    features=list(FEATURES))
    ARTIFACT_DIR.mkdir(exist_ok=True)
    joblib.dump(dict(estimator=estimator, metadata=metadata), MODEL_FILE)
    (ARTIFACT_DIR / 'product-fit-metadata.json').write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2), encoding='utf-8')
    return metadata


def load():
    global _bundle
    if _bundle is None:
        if not MODEL_FILE.is_file():
            raise RuntimeError('本地产品匹配模型文件缺失，请运行 recommendation_model.py')
        import joblib
        _bundle = joblib.load(MODEL_FILE)
        if _bundle['metadata']['version'] != VERSION:
            raise RuntimeError('本地产品匹配模型版本不匹配')
    return _bundle


def infer(features):
    import numpy as np
    bundle = load()
    values = np.asarray([[max(0, min(1, float(features[k]))) for k in FEATURES]])
    pipeline = bundle['estimator']
    scaler, classifier = pipeline.steps[0][1], pipeline.steps[1][1]
    scaled = scaler.transform(values)[0]
    contributions = scaled * classifier.coef_[0]
    logit = float(classifier.intercept_[0] + contributions.sum())
    score = round(100 / (1 + math.exp(-logit)), 1)
    trace = [dict(feature=key, label=label, input=round(float(values[0, i]), 4),
                  log_odds_impact=round(float(contributions[i]), 4),
                  direction='提高适配度' if contributions[i] > 0 else '降低适配度')
             for i, (key, label) in enumerate(zip(FEATURES, LABELS))]
    return dict(score=score, version=VERSION, data_kind='synthetic', trace=trace,
                label=bundle['metadata']['label'])


if __name__ == '__main__':
    print(json.dumps(train(), ensure_ascii=False))
