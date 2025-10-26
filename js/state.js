// js/state.js

// --- CONSTANTES GLOBAIS ---
const NOW = new Date();
// Define o mês e ano atuais para filtro de "Este Mês"
const MONTH_YEAR = NOW.toISOString().slice(0, 7); // 'YYYY-MM'

// --- LÓGICA DE ESTADO ---

// Estado global da aplicação
let appState;

// Define o estado padrão (zerado)
const defaultState = {
    faseAtual: 'sobrevivencia',
    custosFixos: {
        total: 0,
        itens: [] // Formato: { id: Date.now(), nome: "...", valor: 0 }
    },
    configMetas: {
        reservaMeses: 6,
        investNome: "Minha Meta",
        investValor: 6000
    },
    metas: [], // Será populado por rebuildMetasArray
    envelopes: {
        reserva: { nome: "Reserva", saldo: 0, cor: '#3B82F6' }, // blue-500
        pessoal: { nome: "Uso Pessoal", saldo: 0, cor: '#10B981' }, // green-500
        investimento: { nome: "Investimento", saldo: 0, cor: '#F59E0B' } // yellow-500
    },
    fases: {
        sobrevivencia: { reserva: 60, pessoal: 25, investimento: 15 },
        crescimento: { reserva: 40, pessoal: 30, investimento: 30 }
    },
    historicoReceitas: [], // Formato: { id: Date.now(), valor: 0, fonte: "...", data: "YYYY-MM-DD" }
    historicoComparativo: {} // Populado por calculateForecastData
};

/**
 * Salva o estado atual no localStorage
 */
const saveState = () => {
    try {
        localStorage.setItem('freelaFinState', JSON.stringify(appState));
        console.log("DEBUG: Estado salvo.");
    } catch (e) {
        console.error("Erro ao salvar estado no localStorage:", e);
    }
};

/**
 * Carrega o estado do localStorage ou usa o padrão
 */
const loadState = () => {
    try {
        const savedState = localStorage.getItem('freelaFinState');
        if (savedState) {
            appState = JSON.parse(savedState);
            console.log("DEBUG: Estado carregado do localStorage.");
        } else {
            // Deep copy para evitar mutação do defaultState
            appState = JSON.parse(JSON.stringify(defaultState));
            console.log("DEBUG: Estado padrão iniciado.");
        }
    } catch (e) {
        console.error("Erro ao carregar estado:", e);
        appState = JSON.parse(JSON.stringify(defaultState));
    }
};

/**
 * Reseta o estado para o padrão
 */
const resetState = () => {
    if (confirm("Tem certeza que deseja apagar todos os dados? Esta ação não pode ser desfeita.")) {
        appState = JSON.parse(JSON.stringify(defaultState));
        saveState();
        // Recarrega a UI
        populateConfigUI();
        rebuildMetasArray();
        updateAllUI();
        console.log("DEBUG: Estado resetado para o padrão.");
    }
};

/**
 * (Re)constrói o array de metas com base nas configurações
 * Esta função ATUALIZA O ESTADO (appState.metas)
 */
function rebuildMetasArray() {
    const { custosFixos, configMetas, envelopes } = appState;
    
    // Meta 1: Reserva de Emergência
    const metaReservaValor = custosFixos.total * configMetas.reservaMeses;
    const metaReserva = {
        id: 'reserva',
        nome: "Reserva de Emergência",
        descricao: `(${configMetas.reservaMeses} meses de Custo Fixo)`,
        valorAtual: envelopes.reserva.saldo,
        valorObjetivo: metaReservaValor,
        cor: envelopes.reserva.cor
    };

    // Meta 2: Investimento Principal
    const metaInvest = {
        id: 'investimento',
        nome: configMetas.investNome || "Minha Meta",
        descricao: "Meta de investimento principal",
        valorAtual: envelopes.investimento.saldo,
        valorObjetivo: configMetas.investValor,
        cor: envelopes.investimento.cor
    };

    appState.metas = [metaReserva, metaInvest];
    console.log("DEBUG: Metas reconstruídas.");
}

/**
 * Adiciona um novo custo fixo ao estado
 */
function addNewCusto(nome, valor) {
    appState.custosFixos.itens.push({ id: Date.now(), nome, valor });
    recalculateCustoTotal();
}

/**
 * Deleta um custo fixo do estado pelo ID
 */
function deleteCustoById(id) {
    appState.custosFixos.itens = appState.custosFixos.itens.filter(item => item.id !== id);
    recalculateCustoTotal();
}

/**
 * Recalcula o total de custos fixos
 */
function recalculateCustoTotal() {
    appState.custosFixos.total = appState.custosFixos.itens.reduce((acc, item) => acc + item.valor, 0);
}

/**
 * Distribui uma nova receita pelos envelopes
 */
function distributeRevenue(valor) {
    const faseConfig = appState.fases[appState.faseAtual];
    
    // Calcula valores (após custos fixos, se aplicável - regra de negócio a definir)
    // Por hora, distribuindo o valor bruto recebido conforme %
    
    // ATENÇÃO: A regra de negócio "Sobra Est." implica que os custos fixos
    // são pagos primeiro. Vamos assumir que o valor distribuído é a *sobra*
    // do mês. Por simplicidade do protótipo, vamos distribuir o valor *bruto*
    // da receita.
    
    const paraReserva = valor * (faseConfig.reserva / 100);
    const paraPessoal = valor * (faseConfig.pessoal / 100);
    const paraInvestimento = valor * (faseConfig.investimento / 100);

    appState.envelopes.reserva.saldo += paraReserva;
    appState.envelopes.pessoal.saldo += paraPessoal;
    appState.envelopes.investimento.saldo += paraInvestimento;

    console.log("DEBUG: Receita distribuída.");
}

/**
 * Calcula dados de previsão e comparativo
 * @returns {object} - Métricas calculadas (avgRevenue, timeToGoal)
 */
function calculateForecastData() {
    const { historicoReceitas, historicoComparativo, configMetas, fases, faseAtual, metas } = appState;
    
    // 1. Resetar comparativo
    appState.historicoComparativo = {};
    const last12Months = getLast12Months();
    last12Months.forEach(month => {
        appState.historicoComparativo[month] = 0;
    });

    // 2. Popular comparativo com receitas
    let totalRevenueLast12M = 0;
    let monthsWithRevenue = 0;

    historicoReceitas.forEach(receita => {
        const monthYear = receita.data.slice(0, 7); // 'YYYY-MM'
        if (appState.historicoComparativo.hasOwnProperty(monthYear)) {
            appState.historicoComparativo[monthYear] += receita.valor;
            
            // Apenas para média
            totalRevenueLast12M += receita.valor;
            // (Esta lógica de média está simplificada, deveria contar meses únicos)
        }
    });
    
    // 3. Calcular Média de Receita
    // Média simples dos últimos 12 meses (incluindo meses zerados)
    const receitasNosMeses = Object.values(appState.historicoComparativo);
    const mesesComReceita = receitasNosMeses.filter(v => v > 0).length;
    const avgRevenue = mesesComReceita > 0 ? (receitasNosMeses.reduce((a, b) => a + b, 0) / mesesComReceita) : 0;

    // 4. Calcular Tempo para Meta (Investimento)
    const metaInvest = metas.find(m => m.id === 'investimento');
    let timeToGoal = Infinity;

    if (metaInvest && avgRevenue > 0) {
        const percentInvest = fases[faseAtual].investimento / 100;
        const aporteMensal = avgRevenue * percentInvest;
        const valorFaltante = metaInvest.valorObjetivo - metaInvest.valorAtual;
        
        if (valorFaltante > 0 && aporteMensal > 0) {
            timeToGoal = Math.ceil(valorFaltante / aporteMensal);
        } else if (valorFaltante <= 0) {
            timeToGoal = 0; // Meta atingida
        }
    }

    return { avgRevenue, timeToGoal };
}

/**
 * Helper para pegar os últimos 12 meses (ex: '2025-10', '2025-09', ...)
 */
function getLast12Months() {
    const months = [];
    let date = new Date(NOW);
    
    for (let i = 0; i < 12; i++) {
        const y = date.getFullYear();
        const m = (date.getMonth() + 1).toString().padStart(2, '0');
        months.push(`${y}-${m}`);
        date.setMonth(date.getMonth() - 1);
    }
    return months.reverse(); // Do mais antigo para o mais novo
}