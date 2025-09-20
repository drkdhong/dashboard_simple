import json
from flask import Flask, render_template, jsonify, url_for

app = Flask(__name__)

# 가상의 데이터 로드 (실제로는 DB, MLflow 등에서 로드)
def load_model_data():
    try:
        with open('data/model_metrics.json', 'r', encoding='utf-8') as f:
            data = json.load(f)
        return data
    except FileNotFoundError:
        return []

@app.route('/')
def index():
    """
    메인 대시보드 페이지를 렌더링합니다.
    초기 로드 시 필요한 데이터를 템플릿에 전달합니다.
    """
    model_data = load_model_data()
    return render_template('index.html', models=model_data)

@app.route('/api/metrics/<model_name_encoded>')
def get_model_metrics(model_name_encoded):
    """
    특정 모델의 상세 지표를 API로 제공합니다.
    URL 인코딩된 모델 이름을 디코딩하여 사용합니다.
    """
    model_name = model_name_encoded.replace('%20', ' ').replace('%2E', '.') # URL 인코딩된 공백, 점 처리
    
    model_data = load_model_data()
    for model in model_data:
        if model['model_name'] == model_name:
            return jsonify(model)
    return jsonify({"error": "Model not found"}), 404

if __name__ == '__main__':
    app.run(debug=True)
