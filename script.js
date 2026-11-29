// ==========================================
// REGIÃO ESQUECIDA — SISTEMA DA FICHA
// PARTE 1/4 — DADOS, INICIALIZAÇÃO E CARREGAMENTO
// ==========================================

let fichaId = null;

let nivel = 5;
let xp = 0;

let hpMaximo = 20;
let hpAtual = 20;
let pp = 30;

let at = 10;
let df = 10;
let sa = 10;
let sd = 10;
let sp = 10;

let pontos = 10;

// Pontos investidos manualmente em cada atributo.
// São separados dos aumentos automáticos de nível.
let investimentos = {
    at: 0,
    df: 0,
    sa: 0,
    sd: 0,
    sp: 0
};

// Perícias
let pericias = {
    combate: 0,
    forca: 0,
    resistencia: 0,
    resiliencia: 0,
    controleEnergia: 0,
    conhecimento: 0,
    concentracao: 0,
    vontade: 0,
    furtividade: 0,
    reflexos: 0
};

let natureza = "";

// Relação entre atributos e perícias
const PERICIAS_POR_ATRIBUTO = {
    at: ["combate", "forca"],
    df: ["resistencia", "resiliencia"],
    sa: ["controleEnergia", "conhecimento"],
    sd: ["concentracao", "vontade"],
    sp: ["furtividade", "reflexos"]
};

// ==========================================
// DADOS DOS ATRIBUTOS
// ==========================================

function dadosDoAtributo(valor) {
    if (valor >= 100) return "5d15";
    if (valor >= 75) return "4d15";
    if (valor >= 50) return "3d15";
    if (valor >= 25) return "2d15";
    return "1d15";
}

function nivelDoAtributo(valor) {
    if (valor >= 100) return 5;
    if (valor >= 75) return 4;
    if (valor >= 50) return 3;
    if (valor >= 25) return 2;
    return 1;
}

// ==========================================
// DADOS DAS PERÍCIAS
// ==========================================

function dadosDaPericia(valor) {
    if (valor >= 50) return "1d15";
    if (valor >= 40) return "1d12";
    if (valor >= 30) return "1d10";
    if (valor >= 20) return "1d8";
    if (valor >= 10) return "1d6";
    return "1d4";
}

// ==========================================
// DADOS DE DANO DOS GOLPES
// ==========================================

function dadosDoGolpe(poder) {
    poder = Number(poder);

    if (poder >= 20 && poder <= 40) return "1d6";
    if (poder >= 50 && poder <= 60) return "1d8";
    if (poder >= 70 && poder <= 80) return "1d10";
    if (poder >= 90 && poder <= 100) return "1d12";
    if (poder >= 110 && poder <= 120) return "1d15";
    if (poder >= 130 && poder <= 150) return "2d10";

    return "—";
}

// ==========================================
// ACESSO AOS ATRIBUTOS
// ==========================================

function obterAtributo(atributo) {
    const valores = { at, df, sa, sd, sp };
    return valores[atributo] ?? 0;
}

function definirAtributo(atributo, valor) {
    if (atributo === "at") at = valor;
    if (atributo === "df") df = valor;
    if (atributo === "sa") sa = valor;
    if (atributo === "sd") sd = valor;
    if (atributo === "sp") sp = valor;
}

// ==========================================
// INICIAR FICHA
// ==========================================

document.addEventListener("DOMContentLoaded", iniciarFicha);

async function iniciarFicha() {
    try {
        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error) throw error;

        if (!user) {
            window.location.href = "login.html";
            return;
        }

        await carregarFicha(user.id);

    } catch (erro) {
        console.error("Erro ao iniciar ficha:", erro);
        mostrarMensagem("Não foi possível iniciar a ficha.");
    }
}

// ==========================================
// CARREGAR FICHA
// ==========================================

async function carregarFicha(userId) {
    const { data, error } = await supabaseClient
        .from("fichas")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

    if (error) {
        console.error(error);
        mostrarMensagem("Erro ao carregar a ficha.");
        return;
    }

    // FICHA NOVA
    if (!data) {
        const { data: novaFicha, error: erroCriacao } =
            await supabaseClient
                .from("fichas")
                .insert({
                    user_id: userId,
                    nivel: 5,
                    xp: 0,
                    hp_maximo: 20,
                    hp_atual: 20,
                    pp: 30,
                    at: 10,
                    df: 10,
                    sa: 10,
                    sd: 10,
                    sp: 10,
                    pontos: 10,
                    inventario: [],
                    golpes: []
                })
                .select()
                .single();

        if (erroCriacao) {
            console.error(erroCriacao);
            mostrarMensagem("Erro ao criar a ficha.");
            return;
        }

        fichaId = novaFicha.id;
        atualizarTela();
        atualizarSlotsGolpes();
        atualizarPainelPericias();
        return;
    }

    // FICHA EXISTENTE
    fichaId = data.id;

    nivel = Number(data.nivel ?? 5);
    xp = Number(data.xp ?? 0);

    hpMaximo = Number(data.hp_maximo ?? 20);
    hpAtual = Number(data.hp_atual ?? 20);
    pp = Number(data.pp ?? 30);

    at = Number(data.at ?? 10);
    df = Number(data.df ?? 10);
    sa = Number(data.sa ?? 10);
    sd = Number(data.sd ?? 10);
    sp = Number(data.sp ?? 10);

    pontos = Number(data.pontos ?? 10);

    // Carrega os investimentos, caso já existam.
    if (data.investimentos) {
        investimentos = {
            ...investimentos,
            ...data.investimentos
        };
    }

    // Carrega as perícias, caso já existam.
    if (data.pericias) {
        pericias = {
            ...pericias,
            ...data.pericias
        };
    }

    natureza = data.natureza ?? "";

    preencherCampo("nome", data.nome);
    preencherCampo("especie", data.especie);
    preencherCampo("tipo1", data.tipo1);
    preencherCampo("tipo2", data.tipo2);
    preencherCampo("habilidade", data.habilidade);
    preencherCampo("natureza", natureza);
    preencherCampo("itemEquipado", data.item_equipado);
    preencherCampo("condicao", data.condicao ?? "Normal");

    carregarGolpes(data.golpes ?? []);
    carregarInventario(data.inventario ?? []);

    atualizarTela();
    atualizarSlotsGolpes();
    atualizarPainelPericias();

    if (hpAtual <= 0) {
        hpAtual = 0;
        atualizarTela();
        mostrarTelaMorte();
    }
}

// ==========================================
// FUNÇÕES AUXILIARES DE CAMPOS
// ==========================================

function preencherCampo(id, valor) {
    const campo = document.getElementById(id);
    if (campo) campo.value = valor ?? "";
}

function mostrarMensagem(texto) {
    const mensagem = document.getElementById("mensagem");
    if (mensagem) mensagem.textContent = texto;
}

// ==========================================
// CARREGAR GOLPES
// ==========================================

function carregarGolpes(golpes) {
    for (let i = 1; i <= 4; i++) {
        const golpe = golpes[i - 1] ?? {};

        preencherCampo(`golpe${i}Nome`, golpe.nome);
        preencherCampo(`golpe${i}Tipo`, golpe.tipo);
        preencherCampo(`golpe${i}Categoria`, golpe.categoria);
        preencherCampo(`golpe${i}Poder`, golpe.poder ?? golpe.dano);
        preencherCampo(`golpe${i}Precisao`, golpe.precisao);
        preencherCampo(`golpe${i}Efeito`, golpe.efeito);
        preencherCampo(`golpe${i}Descricao`, golpe.descricao);
    }

    atualizarDadosDosGolpes();
}

// ==========================================
// CARREGAR INVENTÁRIO
// ==========================================

function carregarInventario(inventario) {
    for (let i = 1; i <= 5; i++) {
        const item = inventario[i - 1] ?? {};

        preencherCampo(`item${i}Nome`, item.nome);
        preencherCampo(`item${i}Quantidade`, item.quantidade ?? 0);
    }
}

// ==========================================
// COLETAR GOLPES
// ==========================================

function coletarGolpes() {
    const golpes = [];

    for (let i = 1; i <= 4; i++) {
        const nome = document.getElementById(`golpe${i}Nome`);

        if (!nome || !nome.value.trim()) continue;

        const poder = document.getElementById(`golpe${i}Poder`)?.value ?? "";

        golpes.push({
            nome: nome.value.trim(),
            tipo: document.getElementById(`golpe${i}Tipo`)?.value ?? "",
            categoria: document.getElementById(`golpe${i}Categoria`)?.value ?? "",
            poder: poder,
            dano: poder,
            dados: dadosDoGolpe(poder),
            precisao: document.getElementById(`golpe${i}Precisao`)?.value ?? "",
            efeito: document.getElementById(`golpe${i}Efeito`)?.value ?? "",
            descricao: document.getElementById(`golpe${i}Descricao`)?.value ?? ""
        });
    }

    return golpes;
}

// ==========================================
// COLETAR INVENTÁRIO
// ==========================================

function coletarInventario() {
    const inventario = [];

    for (let i = 1; i <= 5; i++) {
        const nome = document.getElementById(`item${i}Nome`);

        if (!nome || !nome.value.trim()) continue;

        inventario.push({
            nome: nome.value.trim(),
            quantidade: Number(
                document.getElementById(`item${i}Quantidade`)?.value
            ) || 0
        });
    }

    return inventario;
}

// ==========================================
// ATUALIZAR DADOS DOS GOLPES NA TELA
// ==========================================

function atualizarDadosDosGolpes() {
    for (let i = 1; i <= 4; i++) {
        const poder = document.getElementById(`golpe${i}Poder`);
        const exibicao = document.getElementById(`golpe${i}Dados`);

        if (poder && exibicao) {
            exibicao.textContent = dadosDoGolpe(poder.value);
        }
    }
}

// ==========================================
// SALVAR FICHA
// ==========================================

async function salvarFicha() {
    if (!fichaId) {
        mostrarMensagem("A ficha ainda não foi carregada.");
        return;
    }

    natureza = document.getElementById("natureza")?.value ?? natureza;

    const dados = {
        nome: document.getElementById("nome")?.value ?? "",
        especie: document.getElementById("especie")?.value ?? "",
        tipo1: document.getElementById("tipo1")?.value ?? "",
        tipo2: document.getElementById("tipo2")?.value ?? "",
        habilidade: document.getElementById("habilidade")?.value ?? "",
        natureza: natureza,

        nivel,
        xp,

        hp_maximo: hpMaximo,
        hp_atual: hpAtual,
        pp,

        at,
        df,
        sa,
        sd,
        sp,

        pontos,
        investimentos,
        pericias,

        golpes: coletarGolpes(),
        inventario: coletarInventario(),

        item_equipado:
            document.getElementById("itemEquipado")?.value ?? "",

        condicao:
            document.getElementById("condicao")?.value ?? "Normal",

        updated_at: new Date().toISOString()
    };

    const { error } = await supabaseClient
        .from("fichas")
        .update(dados)
        .eq("id", fichaId);

    if (error) {
        console.error("Erro ao salvar:", error);
        mostrarMensagem("❌ Erro ao salvar a ficha.");
        return;
    }

    mostrarMensagem("✅ Ficha salva!");
}

// ==========================================
// EXPERIÊNCIA
// ==========================================

function xpNecessario() {
    return 100 + ((nivel - 5) * 50);
}

async function adicionarXP() {
    const campo = document.getElementById("xpGanho");
    const ganho = Number(campo?.value);

    if (!ganho || ganho <= 0) return;

    xp += ganho;
    campo.value = "";

    verificarLevelUp();

    atualizarTela();
    atualizarSlotsGolpes();
    await salvarFicha();
}

async function removerXP() {
    const campo = document.getElementById("xpGanho");
    const valor = Number(campo?.value);

    if (!valor || valor <= 0) return;

    xp = Math.max(0, xp - valor);
    campo.value = "";

    atualizarTela();
    await salvarFicha();
}

// ==========================================
// SUBIR DE NÍVEL
// ==========================================

function verificarLevelUp() {
    while (xp >= xpNecessario()) {
        xp -= xpNecessario();
        nivel++;

        // Aumentos automáticos
        hpMaximo += 3;
        hpAtual = Math.min(hpMaximo, hpAtual + 3);

        at += 2;
        df += 2;
        sa += 2;
        sd += 2;
        sp += 2;

        // Cinco pontos extras a cada dois níveis
        if (nivel >= 7 && (nivel - 5) % 2 === 0) {
            pontos += 5;
        }

        alert(`Você subiu para o nível ${nivel}!`);

        if (nivel === 18) {
            alert("O terceiro espaço de golpe foi desbloqueado!");
        }

        if (nivel === 38) {
            alert("O quarto espaço de golpe foi desbloqueado!");
        }
    }
}

// ==========================================
// PP DOS GOLPES
// ==========================================

async function removerPP() {
    if (pp <= 0) return;

    pp--;
    atualizarTela();
    await salvarFicha();
}

async function adicionarPP() {
    if (pp >= 30) return;

    pp++;
    atualizarTela();
    await salvarFicha();
}

// ==========================================
// DESBLOQUEIO DOS ESPAÇOS DE GOLPE
// ==========================================

function atualizarSlotsGolpes() {
    const bloqueio3 = document.getElementById("bloqueioGolpe3");
    const bloqueio4 = document.getElementById("bloqueioGolpe4");

    const campos3 = document.getElementById("camposGolpe3");
    const campos4 = document.getElementById("camposGolpe4");

    if (bloqueio3) {
        bloqueio3.style.display = nivel >= 18 ? "none" : "block";
    }

    if (campos3) {
        campos3.style.display = nivel >= 18 ? "block" : "none";
    }

    if (bloqueio4) {
        bloqueio4.style.display = nivel >= 38 ? "none" : "block";
    }

    if (campos4) {
        campos4.style.display = nivel >= 38 ? "block" : "none";
    }
}

// ==========================================
// HP — RECEBER DANO
// ==========================================

async function receberDano() {
    const campo = document.getElementById("valorHP");
    const valor = Number(campo?.value);

    if (!valor || valor <= 0) return;

    hpAtual = Math.max(0, hpAtual - valor);
    campo.value = "";

    atualizarTela();

    if (hpAtual <= 0) {
        mostrarTelaMorte();
    }

    await salvarFicha();
}

// ==========================================
// HP — RECEBER CURA
// ==========================================

async function receberCura() {
    const campo = document.getElementById("valorHP");
    const valor = Number(campo?.value);

    if (!valor || valor <= 0) return;

    hpAtual = Math.min(hpMaximo, hpAtual + valor);
    campo.value = "";

    atualizarTela();
    await salvarFicha();
}

// ==========================================
// PONTOS DE PERÍCIA DISPONÍVEIS
// ==========================================

function pontosDePericiaDisponiveis(atributo) {
    return Math.floor((investimentos[atributo] ?? 0) / 5) * 3;
}

function pontosDePericiaUsados(atributo) {
    const nomes = PERICIAS_POR_ATRIBUTO[atributo];

    return nomes.reduce((total, nome) => {
        return total + (Number(pericias[nome]) || 0);
    }, 0);
}

function pontosDePericiaRestantes(atributo) {
    return Math.max(
        0,
        pontosDePericiaDisponiveis(atributo) -
        pontosDePericiaUsados(atributo)
    );
}

// ==========================================
// AUMENTAR ATRIBUTO
// ==========================================

async function aumentarAtributo(atributo) {
    if (pontos <= 0) return;

    if (atributo === "hp") {
        hpMaximo++;
        hpAtual++;
    } else {
        if (!Object.hasOwn(investimentos, atributo)) return;

        definirAtributo(
            atributo,
            obterAtributo(atributo) + 1
        );

        investimentos[atributo]++;
    }

    pontos--;

    atualizarTela();
    atualizarPainelPericias();

    await salvarFicha();
}

// ==========================================
// DIMINUIR ATRIBUTO
// ==========================================

async function diminuirAtributo(atributo) {
    if (atributo === "hp") {
        if (hpMaximo <= 20) return;

        hpMaximo--;
        hpAtual = Math.min(hpAtual, hpMaximo);
        pontos++;

    } else {
        if (!Object.hasOwn(investimentos, atributo)) return;
        if (investimentos[atributo] <= 0) return;

        definirAtributo(
            atributo,
            obterAtributo(atributo) - 1
        );

        investimentos[atributo]--;
        pontos++;

        // Se perdeu pontos investidos no atributo,
        // remove perícias excedentes começando pela segunda.
        const nomes = PERICIAS_POR_ATRIBUTO[atributo];
        let excesso =
            pontosDePericiaUsados(atributo) -
            pontosDePericiaDisponiveis(atributo);

        for (let i = nomes.length - 1; i >= 0 && excesso > 0; i--) {
            const nome = nomes[i];
            const remover = Math.min(pericias[nome], excesso);

            pericias[nome] -= remover;
            excesso -= remover;
        }
    }

    atualizarTela();
    atualizarPainelPericias();

    await salvarFicha();
}

// ==========================================
// DISTRIBUIR PONTOS NAS PERÍCIAS
// ==========================================

async function alterarPericia(nome, quantidade) {
    if (!Object.hasOwn(pericias, nome)) return;

    const atributo = Object.keys(PERICIAS_POR_ATRIBUTO)
        .find(chave => PERICIAS_POR_ATRIBUTO[chave].includes(nome));

    if (!atributo) return;

    const novoValor = Math.max(
        0,
        Number(pericias[nome]) + Number(quantidade)
    );

    const totalUsado = pontosDePericiaUsados(atributo);
    const totalDisponivel = pontosDePericiaDisponiveis(atributo);
    const diferenca = novoValor - pericias[nome];

    if (diferenca > 0 && totalUsado + diferenca > totalDisponivel) {
        mostrarMensagem("Você não tem pontos de perícia disponíveis nesse atributo.");
        return;
    }

    pericias[nome] = novoValor;

    atualizarPainelPericias();
    await salvarFicha();
}

// ==========================================
// ATUALIZAR TELA
// ==========================================

function atualizarTela() {
    definirTexto("nivel", nivel);
    definirTexto("xp", xp);
    definirTexto("xpNecessario", xpNecessario());

    definirTexto("hpAtual", hpAtual);
    definirTexto("hpMaximo", hpMaximo);
    definirTexto("hpMaximoAtributo", hpMaximo);

    definirTexto("pp", pp);
    definirTexto("pontos", pontos);

    atualizarExibicaoAtributo("at", at);
    atualizarExibicaoAtributo("df", df);
    atualizarExibicaoAtributo("sa", sa);
    atualizarExibicaoAtributo("sd", sd);
    atualizarExibicaoAtributo("sp", sp);

    const barra = document.getElementById("barraHP");

    if (barra) {
        const porcentagem = hpMaximo > 0
            ? (hpAtual / hpMaximo) * 100
            : 0;

        barra.style.width = `${Math.max(0, Math.min(100, porcentagem))}%`;
    }

    atualizarDadosDosGolpes();
}

// ==========================================
// ATUALIZAR TEXTO DE UM ELEMENTO
// ==========================================

function definirTexto(id, valor) {
    const elemento = document.getElementById(id);

    if (elemento) {
        elemento.textContent = valor;
    }
}

// ==========================================
// ATUALIZAR EXIBIÇÃO DOS ATRIBUTOS
// ==========================================

function atualizarExibicaoAtributo(nome, valor) {
    definirTexto(nome, valor);
    definirTexto(`${nome}Nivel`, `Nível ${nivelDoAtributo(valor)}`);
    definirTexto(`${nome}Dados`, dadosDoAtributo(valor));
}

// ==========================================
// ATUALIZAR PAINEL DE PERÍCIAS
// ==========================================

function atualizarPainelPericias() {
    for (const [atributo, nomes] of Object.entries(PERICIAS_POR_ATRIBUTO)) {
        definirTexto(
            `pontosPericia${atributo.toUpperCase()}`,
            `${pontosDePericiaUsados(atributo)} / ${pontosDePericiaDisponiveis(atributo)}`
        );

        definirTexto(
            `periciasRestantes${atributo.toUpperCase()}`,
            pontosDePericiaRestantes(atributo)
        );

        for (const nome of nomes) {
            const valor = Number(pericias[nome]) || 0;

            definirTexto(`valor${nome}`, valor);
            definirTexto(`dados${nome}`, dadosDaPericia(valor));
        }
    }
}

// ==========================================
// TELA DE MORTE
// ==========================================

function mostrarTelaMorte() {
    const tela = document.getElementById("telaMorte");

    if (tela) {
        tela.style.display = "flex";
    }
}

// ==========================================
// RESETAR FICHA
// ==========================================

async function resetarFicha() {
    const confirmar = confirm(
        "Tem certeza de que deseja resetar a ficha? Essa ação não pode ser desfeita."
    );

    if (!confirmar) return;

    nivel = 5;
    xp = 0;

    hpMaximo = 20;
    hpAtual = 20;
    pp = 30;

    at = 10;
    df = 10;
    sa = 10;
    sd = 10;
    sp = 10;

    pontos = 10;

    investimentos = {
        at: 0,
        df: 0,
        sa: 0,
        sd: 0,
        sp: 0
    };

    pericias = {
        combate: 0,
        forca: 0,
        resistencia: 0,
        resiliencia: 0,
        controleEnergia: 0,
        conhecimento: 0,
        concentracao: 0,
        vontade: 0,
        furtividade: 0,
        reflexos: 0
    };

    natureza = "";

    const camposParaLimpar = [
        "nome", "especie", "tipo1", "tipo2",
        "habilidade", "natureza", "itemEquipado",
        "item1Nome", "item2Nome", "item3Nome",
        "item4Nome", "item5Nome"
    ];

    camposParaLimpar.forEach(id => preencherCampo(id, ""));

    for (let i = 1; i <= 5; i++) {
        preencherCampo(`item${i}Quantidade`, 0);
    }

    for (let i = 1; i <= 4; i++) {
        preencherCampo(`golpe${i}Nome`, "");
        preencherCampo(`golpe${i}Tipo`, "");
        preencherCampo(`golpe${i}Categoria`, "");
        preencherCampo(`golpe${i}Poder`, "");
        preencherCampo(`golpe${i}Precisao`, "");
        preencherCampo(`golpe${i}Efeito`, "");
        preencherCampo(`golpe${i}Descricao`, "");
    }

    preencherCampo("condicao", "Normal");

    const tela = document.getElementById("telaMorte");

    if (tela) {
        tela.style.display = "none";
    }

    atualizarTela();
    atualizarSlotsGolpes();
    atualizarPainelPericias();

    await salvarFicha();
}

// ==========================================
// EVENTOS DOS CAMPOS DE GOLPE
// ==========================================

document.addEventListener("input", evento => {
    if (evento.target.matches('[id^="golpe"][id$="Poder"]')) {
        atualizarDadosDosGolpes();
    }
});

// ==========================================
// FIM DO SCRIPT
// ==========================================
