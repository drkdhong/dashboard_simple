document.addEventListener('DOMContentLoaded', function() {
    const modelListUl = document.getElementById('modelList');
    const modelItems = modelListUl.querySelectorAll('.model-item');
    const modelDetailsSection = document.getElementById('model-details-section');
    const modelNameDisplay = document.getElementById('modelNameDisplay');
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContentDiv = document.getElementById('tab-content');

    const modelSearch = document.getElementById('modelSearch');
    const statusFilter = document.getElementById('statusFilter');
    const typeFilter = document.getElementById('typeFilter');

    let currentModelId = null;

    // --- 이벤트 리스너 설정 ---
    modelListUl.addEventListener('click', function(event) {
        let targetItem = event.target.closest('.model-item');
        if (targetItem) {
            const modelId = targetItem.dataset.modelId;
            selectModel(modelId);
        }
    });

    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const tabName = this.dataset.tab;
            if (currentModelId) {
                switchTab(tabName, currentModelId);
            } else {
                tabContentDiv.innerHTML = '<p>모델을 먼저 선택해주세요.</p>';
            }
        });
    });

    modelSearch.addEventListener('input', filterModels);
    statusFilter.addEventListener('change', filterModels);
    typeFilter.addEventListener('change', filterModels);

    // --- 모델 필터링 함수 ---
    function filterModels() {
        const searchText = modelSearch.value.toLowerCase();
        const selectedStatus = statusFilter.value.toLowerCase();
        const selectedType = typeFilter.value.toLowerCase();

        modelItems.forEach(item => {
            const modelName = item.querySelector('strong').textContent.toLowerCase();
            const modelStatus = item.querySelector('.model-info small').textContent.split('상태: ')[1].split(' |')[0].toLowerCase();
            // Assuming model type is not directly in model-item HTML,
            // we'd need to fetch or store it if we wanted to filter by it without an API call for each model.
            // For now, type filter will work on the assumption that it's fetched for active model.
            // For a robust client-side filter, all model data should be pre-loaded into JS.
            // For this example, we'll keep type filter simple and potentially less effective if not pre-loaded.
            const modelType = item.dataset.modelType ? item.dataset.modelType.toLowerCase() : '';


            const nameMatch = modelName.includes(searchText);
            const statusMatch = selectedStatus === '' || modelStatus === selectedStatus;
            const typeMatch = selectedType === '' || modelType === selectedType; // This needs `data-model-type` on `li`

            if (nameMatch && statusMatch && typeMatch) {
                item.style.display = '';
            } else {
                item.style.display = 'none';
            }
        });
    }


    // --- 모델 선택 및 상세 정보 로드 함수 ---
    function selectModel(modelId) {
        // Remove active class from previous model
        if (currentModelId) {
            const prevActive = document.querySelector(`.model-item[data-model-id="${currentModelId}"]`);
            if (prevActive) {
                prevActive.classList.remove('active');
            }
        }

        // Add active class to new model
        const newActive = document.querySelector(`.model-item[data-model-id="${modelId}"]`);
        if (newActive) {
            newActive.classList.add('active');
        }

        currentModelId = modelId;
        modelNameDisplay.textContent = '모델 상세 정보 로딩 중...';
        tabContentDiv.innerHTML = '<p>상세 정보를 불러오는 중입니다...</p>';

        // Fetch full model details
        fetch(`/api/models/${modelId}`)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .then(model => {
                modelNameDisplay.textContent = `${model.model_name} (v${model.version})`;
                // Set model type on list item for filtering purposes (if not already set by Jinja)
                newActive.dataset.modelType = model.type;
                // Activate the default tab (Overview)
                switchTab('overview', model);
                // Highlight the default tab button
                tabButtons.forEach(btn => btn.classList.remove('active'));
                document.querySelector('.tab-button[data-tab="overview"]').classList.add('active');
            })
            .catch(error => {
                console.error('Error fetching model details:', error);
                modelNameDisplay.textContent = '모델 상세 정보를 불러오는 데 실패했습니다.';
                tabContentDiv.innerHTML = `<p class="error-message">데이터 로드 중 오류가 발생했습니다: ${error.message}</p>`;
            });
    }

    // --- 탭 전환 함수 ---
    function switchTab(tabName, modelOrId) {
        let model = modelOrId;
        if (typeof modelOrId === 'string') { // If only ID is passed, re-fetch or use cached model data
            // For simplicity, we'll refetch here. In a real app, you'd cache the model object.
             fetch(`/api/models/${modelOrId}`)
                .then(response => response.json())
                .then(data => {
                    model = data;
                    renderTabContent(tabName, model);
                })
                .catch(error => {
                    console.error('Error fetching model for tab:', error);
                    tabContentDiv.innerHTML = `<p class="error-message">탭 내용을 불러오는 데 실패했습니다.</p>`;
                });
        } else {
            renderTabContent(tabName, model);
        }

        // Update active tab button
        tabButtons.forEach(btn => {
            if (btn.dataset.tab === tabName) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    // --- 탭 콘텐츠 렌더링 함수 ---
    function renderTabContent(tabName, model) {
        let html = '';
        switch (tabName) {
            case 'overview':
                html = `
                    <h3>개요</h3>
                    <div class="metric-card-grid">
                        <div class="metric-card">
                            <h3>Accuracy</h3>
                            <p>${model.metrics.accuracy ? model.metrics.accuracy.toFixed(4) : 'N/A'}</p>
                        </div>
                        <div class="metric-card">
                            <h3>Latency (ms)</h3>
                            <p>${model.metrics.latency_ms ? model.metrics.latency_ms.toFixed(2) : 'N/A'}</p>
                        </div>
                        <div class="metric-card">
                            <h3>처리량 (req/s)</h3>
                            <p>${model.metrics.throughput_req_sec ? model.metrics.throughput_req_sec.toFixed(1) : 'N/A'}</p>
                        </div>
                        ${model.type === 'Classification' ? `
                            <div class="metric-card">
                                <h3>F1-Score</h3>
                                <p>${model.metrics.f1_score ? model.metrics.f1_score.toFixed(4) : 'N/A'}</p>
                            </div>` : ''
                        }
                        ${model.type === 'Regression' ? `
                            <div class="metric-card">
                                <h3>RMSE</h3>
                                <p>${model.metrics.rmse ? model.metrics.rmse.toFixed(2) : 'N/A'}</p>
                            </div>` : ''
                        }
                    </div>

                    <h3>모델 메타데이터</h3>
                    <div class="info-grid">
                        <div class="info-item"><strong>배포 환경</strong> <span>${model.environment}</span></div>
                        <div class="info-item"><strong>배포 ID</strong> <span>${model.deployment_id}</span></div>
                        <div class="info-item"><strong>배포 담당자</strong> <span>${model.owner}</span></div>
                        <div class="info-item"><strong>소스 코드 리비전</strong> <span>${model.source_code_rev}</span></div>
                        <div class="info-item"><strong>아티팩트 경로</strong> <span><a href="${model.artifact_path}" target="_blank">${model.artifact_path.split('/').pop()}</a></span></div>
                        <div class="info-item"><strong>모델 설명</strong> <span>${model.description}</span></div>
                    </div>
                    <div class="chart-container">
                        <h3>최근 성능 추이</h3>
                        <div id="overview-perf-chart" class="plotly-graph-div"></div>
                    </div>
                `;
                tabContentDiv.innerHTML = html;
                if (model.performance_history && model.performance_history.length > 0) {
                    renderPerformanceChart('overview-perf-chart', model.performance_history, model.type);
                } else {
                     document.getElementById('overview-perf-chart').innerHTML = '<p>성능 이력 데이터가 없습니다.</p>';
                }
                break;

            case 'performance':
                html = `
                    <h3>성능 이력 분석</h3>
                    <div class="chart-container">
                        <h3>전체 성능 지표 변화</h3>
                        <div id="full-perf-chart" class="plotly-graph-div"></div>
                    </div>
                    ${model.type === 'Classification' ? `
                        <div class="chart-container">
                            <h3>혼동 행렬 (예시)</h3>
                            <img src="https://via.placeholder.com/400x300?text=Confusion+Matrix" alt="Confusion Matrix Example" style="max-width:100%;">
                            <p><em>실제 구현 시 모델 API로부터 혼동 행렬 데이터를 받아 동적으로 그립니다.</em></p>
                        </div>` : ''
                    }
                    ${model.type === 'Regression' ? `
                        <div class="chart-container">
                            <h3>잔차 플롯 (예시)</h3>
                            <img src="https://via.placeholder.com/400x300?text=Residual+Plot" alt="Residual Plot Example" style="max-width:100%;">
                            <p><em>실제 구현 시 모델 API로부터 잔차 데이터를 받아 동적으로 그립니다.</em></p>
                        </div>` : ''
                    }
                `;
                tabContentDiv.innerHTML = html;
                if (model.performance_history && model.performance_history.length > 0) {
                    renderPerformanceChart('full-perf-chart', model.performance_history, model.type, true); // true for full history
                } else {
                    document.getElementById('full-perf-chart').innerHTML = '<p>성능 이력 데이터가 없습니다.</p>';
                }
                break;

            case 'data':
                html = `
                    <h3>데이터 드리프트 모니터링</h3>
                    <p><strong>드리프트 상태:</strong> <span class="status-${model.data_monitoring.drift_status.replace(' ', '_').toLowerCase()}">${model.data_monitoring.drift_status}</span></p>
                    <p><strong>최종 확인:</strong> ${model.data_monitoring.last_checked}</p>
                    ${model.data_monitoring.feature_drifts && model.data_monitoring.feature_drifts.length > 0 ?
                        `<p><strong>드리프트 발생 특징:</strong> ${model.data_monitoring.feature_drifts.join(', ')}</p>` :
                        '<p>특징 드리프트가 감지되지 않았습니다.</p>'
                    }
                    <div class="chart-container">
                        <h3>주요 특징 분포 변화</h3>
                        <div id="feature-dist-chart-age" class="plotly-graph-div"></div>
                        <div id="feature-dist-chart-income" class="plotly-graph-div"></div>
                         ${model.type === 'Regression' ? `
                            <div id="feature-dist-chart-num-rooms" class="plotly-graph-div"></div>` : ''
                        }
                    </div>
                `;
                tabContentDiv.innerHTML = html;
                if (model.data_monitoring.input_feature_distributions) {
                    for (const feature in model.data_monitoring.input_feature_distributions) {
                        renderFeatureDistributionChart(`feature-dist-chart-${feature}`, feature, model.data_monitoring.input_feature_distributions[feature]);
                    }
                }
                break;

            case 'deployment':
                html = `
                    <h3>배포 현황</h3>
                    <p><strong>현재 배포 버전:</strong> ${model.version}</p>
                    <p><strong>배포 환경:</strong> ${model.environment}</p>
                    <p><strong>배포 담당자:</strong> ${model.owner}</p>
                    <button class="action-btn">새 버전 배포</button>
                    <button class="action-btn">이전 버전 롤백</button>
                    <div class="table-container">
                        <h3>배포 이력</h3>
                        <table>
                            <thead>
                                <tr>
                                    <th>버전</th>
                                    <th>배포일시</th>
                                    <th>배포자</th>
                                    <th>상태</th>
                                    <th>오류 메시지</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${model.deployment_history.map(dep => `
                                    <tr>
                                        <td>${dep.version}</td>
                                        <td>${dep.deployed_at}</td>
                                        <td>${dep.deployer}</td>
                                        <td><span class="status-${dep.status.replace(' ', '_').toLowerCase()}">${dep.status}</span></td>
                                        <td>${dep.error_msg || '-'}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                `;
                tabContentDiv.innerHTML = html;
                break;

            case 'logs':
                html = `
                    <h3>모델 로그</h3>
                    <div class="log-filters">
                        <input type="text" placeholder="로그 검색..." style="width: 200px;">
                        <select>
                            <option>모든 레벨</option>
                            <option>INFO</option>
                            <option>WARNING</option>
                            <option>ERROR</option>
                        </select>
                        <button class="action-btn">로그 새로고침</button>
                    </div>
                    <div class="log-viewer">
                        ${model.logs.map(log => `
                            <div class="log-entry">
                                <span class="timestamp">[${log.timestamp}]</span>
                                <span class="level-${log.level}">${log.level}:</span>
                                <span>${log.message}</span>
                            </div>
                        `).join('')}
                        ${model.logs.length === 0 ? '<p>로그 기록이 없습니다.</p>' : ''}
                    </div>
                `;
                tabContentDiv.innerHTML = html;
                break;

            case 'settings':
                html = `
                    <h3>모델 설정</h3>
                    <form>
                        <div class="form-group">
                            <label for="modelDescription">모델 설명:</label>
                            <textarea id="modelDescription" rows="4">${model.description}</textarea>
                        </div>
                        <div class="form-group">
                            <label for="owner">소유자:</label>
                            <input type="text" id="owner" value="${model.owner}">
                        </div>
                        <h4>알림 임계값</h4>
                        <div class="form-group">
                            <label for="accuracyThreshold">Accuracy 최소:</label>
                            <input type="number" id="accuracyThreshold" step="0.001" value="${model.configuration.alert_thresholds.accuracy_min || ''}">
                        </div>
                         ${model.type === 'Regression' ? `
                            <div class="form-group">
                                <label for="rmseThreshold">RMSE 최대:</label>
                                <input type="number" id="rmseThreshold" step="1" value="${model.configuration.alert_thresholds.rmse_max || ''}">
                            </div>` : ''
                        }
                        <div class="form-group">
                            <label for="latencyThreshold">Latency 최대 (ms):</label>
                            <input type="number" id="latencyThreshold" step="1" value="${model.configuration.alert_thresholds.latency_max_ms || ''}">
                        </div>
                         <div class="form-group">
                            <label for="driftThreshold">데이터 드리프트 점수 최대:</label>
                            <input type="number" id="driftThreshold" step="0.01" value="${model.configuration.alert_thresholds.drift_score_max || ''}">
                        </div>

                        <h4>알림 채널</h4>
                        <div class="form-group">
                            <label>
                                <input type="checkbox" name="alert_channel" value="slack" ${model.configuration.alert_channels.includes('slack') ? 'checked' : ''}> Slack
                            </label>
                            <label style="margin-left: 15px;">
                                <input type="checkbox" name="alert_channel" value="email" ${model.configuration.alert_channels.includes('email') ? 'checked' : ''}> Email
                            </label>
                        </div>
                        <div class="form-group">
                            <label for="serviceEndpoint">서비스 엔드포인트 URL:</label>
                            <input type="text" id="serviceEndpoint" value="${model.configuration.service_endpoint}" readonly>
                        </div>
                        <button type="submit">설정 저장</button>
                    </form>
                `;
                tabContentDiv.innerHTML = html;
                // Add event listener for form submission if needed (to send data back to Flask API)
                break;

            default:
                tabContentDiv.innerHTML = '<p>탭 내용을 불러올 수 없습니다.</p>';
        }
    }

    // --- 그래프 렌더링 함수 ---
    function renderPerformanceChart(elementId, historyData, modelType, fullHistory = false) {
        let dates = historyData.map(item => item.date);
        let yValues1, yLabel1, yValues2, yLabel2;
        let traces = [];

        if (modelType === 'Classification') {
            yValues1 = historyData.map(item => item.accuracy);
            yLabel1 = 'Accuracy';
            yValues2 = historyData.map(item => item.f1_score);
            yLabel2 = 'F1-Score';

            traces.push({
                x: dates,
                y: yValues1,
                mode: 'lines+markers',
                name: yLabel1,
                marker: { color: 'blue', size: 6 },
                line: { width: 2 }
            });
            traces.push({
                x: dates,
                y: yValues2,
                mode: 'lines+markers',
                name: yLabel2,
                marker: { color: 'green', size: 6 },
                line: { width: 2 }
            });
        } else if (modelType === 'Regression') {
            yValues1 = historyData.map(item => item.mae);
            yLabel1 = 'MAE';
            yValues2 = historyData.map(item => item.rmse);
            yLabel2 = 'RMSE';

            traces.push({
                x: dates,
                y: yValues1,
                mode: 'lines+markers',
                name: yLabel1,
                marker: { color: 'orange', size: 6 },
                line: { width: 2 }
            });
             traces.push({
                x: dates,
                y: yValues2,
                mode: 'lines+markers',
                name: yLabel2,
                marker: { color: 'red', size: 6 },
                line: { width: 2 }
            });
        }

        const layout = {
            title: fullHistory ? `모델 ${modelType} 성능 이력` : `최근 모델 ${modelType} 성능 추이`,
            xaxis: {
                title: '날짜',
                type: 'date'
            },
            yaxis: {
                title: '값',
                range: modelType === 'Classification' ? [0.8, 1.0] : null, // Adjust range for classification
            },
            hovermode: 'closest'
        };

        Plotly.newPlot(elementId, traces, layout);
    }

    function renderFeatureDistributionChart(elementId, featureName, data) {
        const traceBaseline = {
            x: data.bins,
            y: data.baseline,
            type: 'bar',
            name: '기준 분포 (Baseline)',
            marker: { color: 'rgba(50, 171, 96, 0.6)' }
        };

        const traceCurrent = {
            x: data.bins,
            y: data.current,
            type: 'bar',
            name: '현재 분포 (Current)',
            marker: { color: 'rgba(255, 140, 0, 0.6)' }
        };

        const layout = {
            barmode: 'group',
            title: `${featureName.toUpperCase()} 특징 분포 (${(data.drift_score * 100).toFixed(2)}% Drift)`,
            xaxis: { title: featureName.toUpperCase() },
            yaxis: { title: '빈도' }
        };

        Plotly.newPlot(elementId, [traceBaseline, traceCurrent], layout);
    }


    // --- 초기 로드 시 첫 번째 모델 선택 ---
    if (modelItems.length > 0) {
        modelItems[0].click(); // Simulate click on the first model
    }
});
