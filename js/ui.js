// js/ui.js

// --- VARIÁVEIS GLOBAIS DE UI (Gráficos) ---
let distributionChart, monthlyComparisonChart, forecastChart;
const CHART_FONT_COLOR = '#4B5563'; // text-gray-600

// --- HELPERS DE UI ---
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

/**
 * Formata um número para moeda BRL
 * @param {number} value - O valor a ser formatado
 * @returns {string} - String formatada (ex: R$ 1.234,56)
 */
function formatCurrency(value) {
    if (typeof value !== 'number') {
        value = 0;
    }
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(value);
}

/**
 * Renderiza uma barra de progresso HTML
 * @param {number} valorAtual - O valor atual
 * @param {number} valorObjetivo - O valor alvo
 * @param {string} cor - A cor da barra (hex)
 * @returns {string} - O HTML da barra de progresso
 */
function renderProgressBar(valorAtual, valorObjetivo, cor = '#3B82F6') {
    let percent = 0;
    if (valorObjetivo > 0) {
        percent = (valorAtual / valorObjetivo) * 100;
    }
    if (percent > 100) percent = 100;
    if (percent < 0) percent = 0;

    return `
        <div class="flex justify-between text-sm font-semibold mb-1">
            <span class="text-gray-700">${formatCurrency(valorAtual)}</span>
            <span class="text-gray-500">${formatCurrency(valorObjetivo)}</span>
        </div>
        <div class="w-full bg-gray-200 rounded-full h-3">
            <div class="h-3 rounded-full" style="width: ${percent}%; background-color: ${cor};"></div>
        </div>
    `;
}

// --- CONTROLE DE NAVEGAÇÃO (SPA) ---

/**
 * Gerencia a troca de páginas (abas)
 * @param {string} pageId - O ID da página (ex: 'dashboard')
 */
function showPage(pageId) {
    // Esconde todas as páginas
    $$('.page').forEach(page => {
        page.classList.remove('active');
    });
    // Mostra a página alvo
    const targetPage = $(`#page-${pageId}`);
    if (targetPage) {
        targetPage.classList.add('active');
    }

    // Atualiza estilos dos botões de navegação
    $$('.nav-btn').forEach(btn => {
        if (btn.dataset.page === pageId) {
            btn.classList.add('text-blue-600', 'bg-blue-50');
            btn.classList.remove('text-gray-500', 'hover:text-blue-600', 'hover:bg-blue-50');
        } else {
            btn.classList.remove('text-blue-600', 'bg-blue-50');
            btn.classList.add('text-gray-500', 'hover:text-blue-600', 'hover:bg-blue-50');
        }
    });

    // Atualiza o título do Header
    const titles = {
        dashboard: "Seu resumo financeiro",
        metas: "Suas metas e previsões",
        historico: "Histórico de Receitas",
        config: "Configurações da Aplicação"
    };
    $('#header-subtitle').textContent = titles[pageId] || "Seu resumo financeiro";
}

// --- MODAL (Receita) ---

function showModal() {
    $('#revenue-modal').classList.remove('hidden');
    // Preenche a data atual no modal
    $('#revenue-data').valueAsDate = new Date();
}

function hideModal() {
    $('#revenue-modal').classList.add('hidden');
    $('#revenue-form').reset();
}


// --- INICIALIZAÇÃO DE GRÁFICOS ---

/**
 * Inicializa todos os gráficos com dados vazios
 */
function initAllCharts() {
    initDashboardChart();
    initMetasChart();
    initForecastChart();
}

/**
 * Inicia o gráfico de Rosca (Distribuição)
 */
function initDashboardChart() {
    const ctx = $('#distributionChart').getContext('2d');
    if (distributionChart) distributionChart.destroy();
    distributionChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Reserva', 'Pessoal', 'Investimento'],
            datasets: [{
                data: [0, 0, 0],
                backgroundColor: ['#3B82F6', '#10B981', '#F59E0B'],
                borderWidth: 0,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '70%',
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.label}: ${formatCurrency(context.raw)}`;
                        }
                    }
                }
            }
        }
    });
}

/**
 * Inicia o gráfico de Barras (Comparativo Mensal)
 */
function initMetasChart() {
    const ctx = $('#monthlyComparisonChart').getContext('2d');
    if (monthlyComparisonChart) monthlyComparisonChart.destroy();
    monthlyComparisonChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [], // Ex: ['Jan', 'Fev', 'Mar']
            datasets: [{
                label: 'Receita Mensal',
                data: [], // Ex: [1200, 1900, 3000]
                backgroundColor: '#3B82F6',
                borderRadius: 4,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `Receita: ${formatCurrency(context.raw)}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { 
                        color: CHART_FONT_COLOR,
                        callback: (value) => formatCurrency(value)
                    }
                },
                x: { ticks: { color: CHART_FONT_COLOR } }
            }
        }
    });
}

/**
 * Inicia o gráfico de Linha (Previsão)
 */
function initForecastChart() {
    const ctx = $('#forecastChart').getContext('2d');
    if (forecastChart) forecastChart.destroy();
    forecastChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [], // Ex: ['Mês 1', 'Mês 2', ...]
            datasets: [
                {
                    label: 'Projeção Meta',
                    data: [], // Ex: [500, 1000, 1500]
                    borderColor: '#3B82F6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    fill: true,
                    tension: 0.1
                },
                {
                    label: 'Valor da Meta',
                    data: [], // Ex: [6000, 6000, 6000]
                    borderColor: '#EF4444',
                    borderDash: [5, 5],
                    fill: false,
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true, position: 'bottom', labels: { color: CHART_FONT_COLOR } },
                tooltip: {
                    callbacks: {
                        label: (context) => `${context.dataset.label}: ${formatCurrency(context.raw)}`
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { 
                        color: CHART_FONT_COLOR,
                        callback: (value) => formatCurrency(value)
                    }
                },
                x: { ticks: { color: CHART_FONT_COLOR } }
            }
        }
    });
}


// --- FUNÇÕES DE ATUALIZAÇÃO DE UI ---

/**
 * Atualiza todos os componentes da UI com base no appState
 */
function updateAllUI() {
    console.log("DEBUG: Atualizando toda a UI...");
    
    // Calcula dados de previsão
    const forecastMetrics = calculateForecastData();

    // Atualiza componentes
    updateDashboardSummary();
    updateDashboardChart();
    updateDistributionLegend();
    updateGoals();
    updateAIInsight();
    updateHistorico();
    updateMetasChart();
    updateForecastInfo(forecastMetrics);
    updateForecastChart(forecastMetrics);
    updateSimulationUI(); // Atualiza simulação com valor atual do slider

    // Atualiza o seletor de fase
    $('#fase-toggle').value = appState.faseAtual;
    
    // Habilita/Desabilita botão de exportar
    $('#export-csv-btn').disabled = appState.historicoReceitas.length === 0;
}

/**
 * Atualiza o resumo do Dashboard (Entrada, Sobra, Custos)
 */
function updateDashboardSummary() {
    const { historicoReceitas, custosFixos } = appState;

    // Calcula entrada total "Este Mês"
    const receitaMes = historicoReceitas
        .filter(r => r.data.startsWith(MONTH_YEAR))
        .reduce((acc, r) => acc + r.valor, 0);

    const sobraEstimada = receitaMes - custosFixos.total;

    $('#summary-total').textContent = formatCurrency(receitaMes);
    $('#summary-sobra').textContent = formatCurrency(sobraEstimada);
    $('#summary-custos').textContent = formatCurrency(custosFixos.total);
}

/**
 * Atualiza o gráfico de Rosca (Distribuição)
 */
function updateDashboardChart() {
    if (!distributionChart) return;
    
    const { envelopes } = appState;
    const data = [
        envelopes.reserva.saldo,
        envelopes.pessoal.saldo,
        envelopes.investimento.saldo
    ];
    const labels = Object.values(envelopes).map(e => e.nome);
    const colors = Object.values(envelopes).map(e => e.cor);

    distributionChart.data.labels = labels;
    distributionChart.data.datasets[0].data = data;
    distributionChart.data.datasets[0].backgroundColor = colors;
    
    distributionChart.update();
}

/**
 * Atualiza a legenda do gráfico de distribuição
 */
function updateDistributionLegend() {
    const legendEl = $('#distribution-legend');
    const placeholder = $('#distribution-placeholder');
    const { envelopes } = appState;
    
    const total = Object.values(envelopes).reduce((acc, e) => acc + e.saldo, 0);
    
    if (total === 0) {
        legendEl.innerHTML = '';
        placeholder.classList.remove('hidden');
        return;
    }
    
    placeholder.classList.add('hidden');
    legendEl.innerHTML = ''; // Limpa

    Object.values(envelopes).forEach(env => {
        const percent = total > 0 ? (env.saldo / total * 100).toFixed(0) : 0;
        const el = document.createElement('div');
        el.className = 'flex items-center justify-between text-sm';
        el.innerHTML = `
            <div class="flex items-center">
                <span class="w-3 h-3 rounded-full mr-2" style="background-color: ${env.cor};"></span>
                <span class="font-semibold text-gray-700">${env.nome}</span>
            </div>
            <div class="text-right">
                <span class="font-bold text-gray-800">${formatCurrency(env.saldo)}</span>
                <span class="text-xs text-gray-500 ml-1">(${percent}%)</span>
            </div>
        `;
        legendEl.appendChild(el);
    });
}

/**
 * Atualiza as listas de metas no Dashboard e na aba Metas
 */
function updateGoals() {
    const { metas } = appState;
    const dashList = $('#dashboard-goals-list');
    const dashPlaceholder = $('#goals-placeholder');
    
    const metaReservaEl = $('#meta-reserva-detalhe');
    const metaInvestEl = $('#meta-invest-detalhe');
    $('#meta-invest-title').textContent = appState.configMetas.investNome || "Minha Meta";

    if (metas.length === 0 || metas.every(m => m.valorObjetivo === 0)) {
        dashList.innerHTML = '';
        dashPlaceholder.classList.remove('hidden');
        metaReservaEl.innerHTML = '<p class="text-center text-sm text-gray-500">Defina seus custos fixos na aba "Config.".</p>';
        metaInvestEl.innerHTML = '<p class="text-center text-sm text-gray-500">Defina sua meta na aba "Config.".</p>';
        return;
    }

    dashPlaceholder.classList.add('hidden');
    dashList.innerHTML = '';
    metaReservaEl.innerHTML = '';
    metaInvestEl.innerHTML = '';

    metas.forEach(meta => {
        // Renderiza no Dashboard
        const dashItem = document.createElement('div');
        dashItem.innerHTML = `
            <h4 class="text-md font-semibold text-gray-700">${meta.nome}</h4>
            ${renderProgressBar(meta.valorAtual, meta.valorObjetivo, meta.cor)}
        `;
        dashList.appendChild(dashItem);
        
        // Renderiza na Aba Metas
        const detailItem = document.createElement('div');
        detailItem.innerHTML = `
            <p class="text-sm text-gray-500 mb-2">${meta.descricao}</p>
            ${renderProgressBar(meta.valorAtual, meta.valorObjetivo, meta.cor)}
        `;
        
        if (meta.id === 'reserva') {
            metaReservaEl.appendChild(detailItem);
        } else if (meta.id === 'investimento') {
            metaInvestEl.appendChild(detailItem);
        }
    });
}

/**
 * Atualiza o card de Insights de IA (lógica simples)
 */
function updateAIInsight() {
    const insightList = $('#ai-insight-list');
    const { custosFixos, historicoReceitas } = appState;
    
    insightList.innerHTML = ''; // Limpa
    let insights = 0;

    if (custosFixos.total === 0) {
        insightList.innerHTML += '<li>Configure seus custos fixos na aba "Config." para começar.</li>';
        insights++;
    }
    if (historicoReceitas.length === 0) {
        insightList.innerHTML += '<li>Adicione sua primeira receita usando o botão "+" para ver a mágica.</li>';
        insights++;
    }
    
    const receitaMes = historicoReceitas
        .filter(r => r.data.startsWith(MONTH_YEAR))
        .reduce((acc, r) => acc + r.valor, 0);
    
    if (receitaMes > 0 && custosFixos.total > 0) {
        if (receitaMes < custosFixos.total) {
            insightList.innerHTML += '<li class="text-red-700 font-semibold">Atenção: Sua receita este mês está abaixo dos seus custos fixos.</li>';
            insights++;
        } else {
             insightList.innerHTML += '<li class="text-green-700 font-semibold">Parabéns! Sua receita este mês cobriu seus custos fixos.</li>';
            insights++;
        }
    }

    if (insights === 0) {
        insightList.innerHTML = '<li>Tudo certo! Continue adicionando receitas e acompanhando suas metas.</li>';
    }
}

/**
 * Atualiza o Histórico de Receitas
 */
function updateHistorico() {
    const listEl = $('#historico-list');
    const placeholder = $('#historico-placeholder');
    const { historicoReceitas } = appState;

    // Ordena do mais novo para o mais antigo
    const receitasOrdenadas = [...historicoReceitas].sort((a, b) => new Date(b.data) - new Date(a.data));
    
    if (receitasOrdenadas.length === 0) {
        listEl.innerHTML = ''; // Limpa
        placeholder.classList.remove('hidden');
        listEl.appendChild(placeholder);
        return;
    }
    
    placeholder.classList.add('hidden');
    listEl.innerHTML = ''; // Limpa

    receitasOrdenadas.forEach(receita => {
        const item = document.createElement('div');
        item.className = 'flex justify-between items-center p-4 border-b border-gray-100';
        
        const dataFormatada = new Date(receita.data + 'T12:00:00') // Trata fuso
            .toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
            
        item.innerHTML = `
            <div>
                <p class="font-bold text-gray-800">${receita.fonte || 'Receita'}</p>
                <p class="text-sm text-gray-500">${dataFormatada}</p>
            </div>
            <p class="font-bold text-lg text-green-600">${formatCurrency(receita.valor)}</p>
        `;
        listEl.appendChild(item);
    });
}

/**
 * Atualiza o gráfico de Barras (Comparativo Mensal)
 */
function updateMetasChart() {
    if (!monthlyComparisonChart) return;
    
    const labels = Object.keys(appState.historicoComparativo).map(key => {
        const [year, month] = key.split('-');
        return `${month}/${year.slice(2)}`;
    });
    const data = Object.values(appState.historicoComparativo);

    monthlyComparisonChart.data.labels = labels;
    monthlyComparisonChart.data.datasets[0].data = data;
    monthlyComparisonChart.update();
}

/**
 * Atualiza os textos de info da Previsão
 */
function updateForecastInfo({ avgRevenue, timeToGoal }) {
    $('#forecast-avg-revenue').textContent = formatCurrency(avgRevenue);
    
    const timeEl = $('#forecast-time-to-goal p');
    if (timeToGoal === 0) {
        timeEl.textContent = 'Meta Atingida!';
        timeEl.classList.add('text-green-600');
        timeEl.classList.remove('text-blue-600');
    } else if (isFinite(timeToGoal)) {
        timeEl.textContent = `${timeToGoal} meses`;
        timeEl.classList.remove('text-green-600');
        timeEl.classList.add('text-blue-600');
    } else {
        timeEl.textContent = '-- meses';
        timeEl.classList.remove('text-green-600');
        timeEl.classList.add('text-blue-600');
    }
}

/**
 * Atualiza o gráfico de Linha (Previsão)
 */
function updateForecastChart({ avgRevenue, timeToGoal }) {
    if (!forecastChart) return;
    
    const { metas, fases, faseAtual } = appState;
    const metaInvest = metas.find(m => m.id === 'investimento');
    
    if (!metaInvest || !isFinite(timeToGoal) || timeToGoal === 0) {
        // Limpa gráfico se não há meta ou previsão
        forecastChart.data.labels = [];
        forecastChart.data.datasets[0].data = [];
        forecastChart.data.datasets[1].data = [];
        forecastChart.update();
        return;
    }
    
    const percentInvest = fases[faseAtual].investimento / 100;
    const aporteMensal = avgRevenue * percentInvest;
    
    let labels = [];
    let projecaoData = [];
    let metaData = [];
    
    let saldoAtual = metaInvest.valorAtual;
    
    for (let i = 0; i <= timeToGoal; i++) {
        labels.push(i === 0 ? 'Hoje' : `Mês ${i}`);
        projecaoData.push(saldoAtual + (aporteMensal * i));
        metaData.push(metaInvest.valorObjetivo);
    }
    
    forecastChart.data.labels = labels;
    forecastChart.data.datasets[0].data = projecaoData;
    forecastChart.data.datasets[1].data = metaData;
    forecastChart.update();
}


/**
 * Atualiza a UI de Simulação
 */
function updateSimulationUI(valor = null) {
    if (valor === null) {
        valor = parseFloat($('#simulation-slider').value);
    }
    
    $('#simulation-slider-value').textContent = formatCurrency(parseFloat(valor));
    
    const faseConfig = appState.fases[appState.faseAtual];
    const faseNome = appState.faseAtual.charAt(0).toUpperCase() + appState.faseAtual.slice(1);
    
    const paraReserva = valor * (faseConfig.reserva / 100);
    const paraPessoal = valor * (faseConfig.pessoal / 100);
    const paraInvestimento = valor * (faseConfig.investimento / 100);

    $('#sim-fase').textContent = faseNome;
    $('#simulation-results').innerHTML = `
        <div class="flex justify-between"><span>${appState.envelopes.reserva.nome}:</span> <span class="font-semibold">${formatCurrency(paraReserva)}</span></div>
        <div class="flex justify-between"><span>${appState.envelopes.pessoal.nome}:</span> <span class="font-semibold">${formatCurrency(paraPessoal)}</span></div>
        <div class="flex justify-between"><span>${appState.envelopes.investimento.nome}:</span> <span class="font-semibold">${formatCurrency(paraInvestimento)}</span></div>
    `;
}

// --- FUNÇÕES DA ABA CONFIG ---

/**
 * Preenche a UI de Configurações com dados do appState
 */
function populateConfigUI() {
    const { configMetas, fases } = appState;
    
    // Metas
    $('#config-meta-reserva-meses').value = configMetas.reservaMeses;
    $('#config-meta-invest-nome').value = configMetas.investNome;
    $('#config-meta-invest-valor').value = configMetas.investValor;
    
    // Fases
    $('#config-fase-sobre-reserva').value = fases.sobrevivencia.reserva;
    $('#config-fase-sobre-pessoal').value = fases.sobrevivencia.pessoal;
    $('#config-fase-sobre-invest').value = fases.sobrevivencia.investimento;
    
    $('#config-fase-cresc-reserva').value = fases.crescimento.reserva;
    $('#config-fase-cresc-pessoal').value = fases.crescimento.pessoal;
    $('#config-fase-cresc-invest').value = fases.crescimento.investimento;
    
    // Valida totais
    validatePercentInputs('sobrevivencia');
    validatePercentInputs('crescimento');
    
    // Renderiza lista de custos
    renderCustosList();
}

/**
 * Renderiza a lista de custos fixos na aba Config
 */
function renderCustosList() {
    const listEl = $('#config-custos-list');
    const placeholder = $('#custos-placeholder');
    const { itens, total } = appState.custosFixos;
    
    // Atualiza total
    $('#config-custo-total').value = formatCurrency(total);
    
    if (itens.length === 0) {
        listEl.innerHTML = '';
        placeholder.classList.remove('hidden');
        listEl.appendChild(placeholder);
        return;
    }
    
    placeholder.classList.add('hidden');
    listEl.innerHTML = '';
    
    itens.forEach(item => {
        const el = document.createElement('div');
        el.className = 'flex justify-between items-center bg-gray-50 p-2 rounded-lg';
        el.innerHTML = `
            <span class="text-gray-700">${item.nome}</span>
            <div>
                <span class="font-semibold text-gray-800">${formatCurrency(item.valor)}</span>
                <button data-id="${item.id}" class="delete-custo-btn ml-2 text-red-500 hover:text-red-700 px-2">X</button>
            </div>
        `;
        listEl.appendChild(el);
    });
}

/**
 * Valida os inputs de porcentagem para uma fase
 * @param {string} fase - 'sobrevivencia' ou 'crescimento'
 */
function validatePercentInputs(fase) {
    const inputs = $$(`.config-fase-input[data-fase="${fase}"]`);
    const totalEl = $(`#total-${fase}`);
    
    let total = 0;
    inputs.forEach(input => {
        total += parseFloat(input.value) || 0;
    });
    
    totalEl.textContent = `Total: ${total}%`;
    
    if (total === 100) {
        totalEl.classList.remove('invalid');
    } else {
        totalEl.classList.add('invalid');
    }
}

// --- EXPORTAR CSV ---

/**
 * Gera e baixa um CSV do histórico de receitas
 */
function exportToCSV() {
    const { historicoReceitas } = appState;
    if (historicoReceitas.length === 0) return;

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Data,Fonte,Valor\n"; // Header

    historicoReceitas.forEach(row => {
        csvContent += `${row.data},"${row.fonte}",${row.valor}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "freelafin_historico.csv");
    document.body.appendChild(link);
    
    link.click();
    document.body.removeChild(link);
}