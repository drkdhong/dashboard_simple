import json
from flask import Flask, render_template, jsonify, url_for

app = Flask(__name__)

# 가상의 데이터 로드 함수 (실제로는 DB, MLflow, Prometheus 등에서 로드)
def load_model_data():
    try:
        with open('data/model_data.json', 'r', encoding='utf-8') as f:
            data = json.load(f)
        return data
    except FileNotFoundError:
        print("Error: model_data.json not found. Please create it.")
        return []
    except json.JSONDecodeError:
        print("Error: model_data.json is not valid JSON.")
        return []

@app.route('/')
def index():
    """
    메인 MLOps 대시보드 페이지를 렌더링합니다.
    """
    model_data = load_model_data()
    return render_template('index.html', models=model_data)

@app.route('/api/models/<model_id>')
def get_model_details(model_id):
    """
    특정 모델의 모든 상세 정보를 JSON API로 제공합니다.
    """
    model_data = load_model_data()
    for model in model_data:
        if model['id'] == model_id:
            return jsonify(model)
    return jsonify({"error": "Model not found"}), 404

if __name__ == '__main__':
    app.run(debug=True) # 개발 시 debug=True, 배포 시에는 False로 변경
