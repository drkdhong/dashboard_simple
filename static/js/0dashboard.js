document.addEventListener('DOMContentLoaded', function() {
    const modelItems = document.querySelectorAll('.model-item');
    const modelDetailsDiv = document.getElementById('model-details');

    modelItems.forEach(item => {
        item.addEventListener('click', function() {
            const modelName = this.dataset.modelName;
            fetchModelDetails(modelName);
        });
    });

    function fetchModelDetails(modelName) {
        // 모델 이름을 URL 인코딩하여 안전하게 전달
        const encodedModelName = encodeURIComponent(modelName);
        fetch(`/api/metrics/${encodedModelName}`)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                displayModelDetails(data);
            })
            .catch(error => {
                console.error('Error fetching model details:', error);
                modelDetailsDiv.innerHTML = `<p>모델 상세 정보를 불러오는 데 실패했습니다: ${error.message}</p>`;
            });
    }

    function displayModelDetails(model) {
        let html = `
            <h2>${model.model_name} (v${model.version})</h2>
            <p><strong>배포일:</strong> ${model.deployed_at}</p>
            <p><strong>현재 상태:</strong> <span class="status-${model.status.toLowerCase()}">${model.status}</span></p>
            <h3>핵심 지표:</h3>
            <ul>
        `;
        for (const metricName in model.metrics) {
            html += `<li class="metric-item"><strong>${metricName.replace('_', ' ').toUpperCase()}:</strong> ${model.metrics[metricName].toFixed(4)}</li>`;
        }
        html += `</ul>`;

        // 성능 이력 그래프 컨테이너 추가
        html += `
            <h3>성능 이력 (Accuracy):</h3>
            <div id="performance-chart" class="plotly-graph-div"></div>
        `;

        modelDetailsDiv.innerHTML = html;

        // Plotly 그래프 그리기 (성능 이력)
        if (model.performance_history && model.performance_history.length > 0) {
            const dates = model.performance_history.map(item => item.date);
            const accuracies = model.performance_history.map(item => item.accuracy);

            const trace = {
                x: dates,
                y: accuracies,
                mode: 'lines+markers',
                name: 'Accuracy',
                marker: {
                    color: 'blue',
                    size: 8
                },
                line: {
                    color: 'blue',
                    width: 2
                }
            };

            const layout = {
                title: '모델 Accuracy 변화 추이',
                xaxis: {
                    title: '날짜',
                    type: 'date'
                },
                yaxis: {
                    title: 'Accuracy',
                    range: [0.8, 1.0] // Accuracy 범위 조정 가능
                },
                hovermode: 'closest'
            };

            Plotly.newPlot('performance-chart', [trace], layout);
        } else {
            const chartDiv = document.getElementById('performance-chart');
            if (chartDiv) {
                chartDiv.innerHTML = '<p>성능 이력 데이터가 없습니다.</p>';
            }
        }
    }

    // 페이지 로드 시 첫 번째 모델의 상세 정보를 자동으로 로드
    if (modelItems.length > 0) {
        modelItems[0].click();
    }
});
