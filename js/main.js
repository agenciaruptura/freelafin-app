// js/main.js

/**
 * Função principal de inicialização
 */
function initApp() {
    loadState();
    populateConfigUI(); // Preenche config ANTES de calcular metas
    rebuildMetasArray();
    initAllCharts();
    updateAllUI();
    setupEventListeners();
    
    console.log("DEBUG: Aplicação iniciada.");
}

/**
 * Configura todos os event listeners da aplicação
 */
function setupEventListeners() {
    
    // --- Navegação ---
    $$('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => showPage(e.currentTarget.dataset.page));
    });
    
    // --- Modal de Receita ---
    $('#add-revenue-btn').addEventListener('click', showModal);
    $('#modal-cancel-btn').addEventListener('click', hideModal);
    $('#revenue-form').addEventListener('submit', handleRevenueSubmit);

    // --- Aba Config: Custos ---
    $('#form-add-custo').addEventListener('submit', handleCustoSubmit);
    $('#config-custos-list').addEventListener('click', handleCustoDelete); // Delegação

    // --- Aba Config: Metas e Fases (Inputs) ---
    // Usar 'change' para salvar quando o usuário sair do campo
    $('#config-meta-reserva-meses').addEventListener('change', handleConfigChange);
    $('#config-meta-invest-nome').addEventListener('change', handleConfigChange);
    $('#config-meta-invest-valor').addEventListener('change', handleConfigChange);
    $$('.config-fase-input').forEach(input => {
        input.addEventListener('change', handleConfigChange);
        // Validar em tempo real enquanto digita
        input.addEventListener('input', () => validatePercentInputs(input.dataset.fase));
    });

    // --- Toggle de Fase (Header) ---
    $('#fase-toggle').addEventListener('change', handleFaseToggle);

    // --- Simulação (Aba Metas) ---
    $('#simulation-slider').addEventListener('input', (e) => updateSimulationUI(e.target.value));

    // --- Ações (Reset e Export) ---
    $('#reset-defaults-btn').addEventListener('click', resetState);
    $('#export-csv-btn').addEventListener('click', exportToCSV);
}

// --- HANDLERS DE EVENTOS ---

/**
 * Handler para submit do formulário de receita
 */
function handleRevenueSubmit(e) {
    e.preventDefault();
    
    const valor = parseFloat($('#revenue-valor').value);
    const fonte = $('#revenue-fonte').value;
    const data = $('#revenue-data').value;
    
    if (isNaN(valor) || valor <= 0 || !fonte || !data) {
        alert("Por favor, preencha todos os campos corretamente.");
        return;
    }
    
    // 1. Adiciona ao histórico
    const newRevenue = {
        id: Date.now(),
        valor,
        fonte,
        data
    };
    appState.historicoReceitas.push(newRevenue);
    
    // 2. Distribui o valor
    distributeRevenue(valor);
    
    // 3. Atualiza metas (o saldo mudou)
    rebuildMetasArray();
    
    // 4. Salva e Atualiza
    saveState();
    updateAllUI();
    hideModal();
    e.target.reset();
}

/**
 * Handler para submit do formulário de custo
 */
function handleCustoSubmit(e) {
    e.preventDefault();
    const nomeInput = $('#input-custo-nome');
    const valorInput = $('#input-custo-valor');
    
    const nome = nomeInput.value;
    const valor = parseFloat(valorInput.value);
    
    if (!nome || isNaN(valor) || valor <= 0) {
        alert("Por favor, preencha o nome e um valor válido para o custo.");
        return;
    }
    
    // 1. Atualiza Estado
    addNewCusto(nome, valor);
    
    // 2. Recalcula Metas (dependem do custo total)
    rebuildMetasArray();
    
    // 3. Salva e Atualiza UI
    saveState();
    renderCustosList(); // Atualiza só a lista de custos
    updateAllUI();      // Atualiza o resto (resumo, metas)
    
    e.target.reset();
}

/**
 * Handler para deletar um custo (via delegação)
 */
function handleCustoDelete(e) {
    if (e.target.classList.contains('delete-custo-btn')) {
        const id = parseInt(e.target.dataset.id);
        
        // 1. Atualiza Estado
        deleteCustoById(id);
        
        // 2. Recalcula Metas
        rebuildMetasArray();
        
        // 3. Salva e Atualiza UI
        saveState();
        renderCustosList();
        updateAllUI();
    }
}

/**
 * Handler para mudanças em QUALQUER input da aba Config
 */
function handleConfigChange(e) {
    const target = e.target;
    const value = target.type === 'number' ? parseFloat(target.value) : target.value;
    const id = target.id;

    try {
        switch(id) {
            // Metas
            case 'config-meta-reserva-meses':
                appState.configMetas.reservaMeses = value;
                break;
            case 'config-meta-invest-nome':
                appState.configMetas.investNome = value;
                break;
            case 'config-meta-invest-valor':
                appState.configMetas.investValor = value;
                break;
            
            // Fase Sobrevivência
            case 'config-fase-sobre-reserva':
                appState.fases.sobrevivencia.reserva = value;
                break;
            case 'config-fase-sobre-pessoal':
                appState.fases.sobrevivencia.pessoal = value;
                break;
            case 'config-fase-sobre-invest':
                appState.fases.sobrevivencia.investimento = value;
                break;
            
            // Fase Crescimento
            case 'config-fase-cresc-reserva':
                appState.fases.crescimento.reserva = value;
                break;
            case 'config-fase-cresc-pessoal':
                appState.fases.crescimento.pessoal = value;
                break;
            case 'config-fase-cresc-invest':
                appState.fases.crescimento.investimento = value;
                break;
        }
        
        // Recalcula metas se algo relevante mudou
        if (id.startsWith('config-meta-')) {
            rebuildMetasArray();
        }
        
        saveState();
        updateAllUI(); // Atualiza tudo pois metas ou fases podem ter mudado
        
        console.log(`DEBUG: Config ${id} alterada.`);
        
    } catch (err) {
        console.error("Erro ao salvar configuração:", err);
    }
}

/**
 * Handler para a troca de Fase no header
 */
function handleFaseToggle(e) {
    appState.faseAtual = e.target.value;
    saveState();
    updateAllUI(); // Atualiza simulação e previsão
    console.log(`DEBUG: Fase alterada para ${appState.faseAtual}`);
}


// --- INICIALIZAÇÃO ---
document.addEventListener('DOMContentLoaded', initApp);