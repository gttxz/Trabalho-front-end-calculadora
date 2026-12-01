// ---------- Utilidades ----------
const moeda = (v) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const numero = (id) => parseFloat(document.getElementById(id).value);

function mostrarErro(destino, mensagem) {
  destino.innerHTML = `<div class="erro">${mensagem}</div>`;
}

// ---------- Abas ----------
const abas = document.querySelectorAll(".aba");
const paineis = document.querySelectorAll(".painel");

abas.forEach((aba) => {
  aba.addEventListener("click", () => {
    abas.forEach((a) => {
      a.classList.remove("ativa");
      a.setAttribute("aria-selected", "false");
    });
    paineis.forEach((p) => p.classList.remove("ativo"));

    aba.classList.add("ativa");
    aba.setAttribute("aria-selected", "true");
    document.getElementById(aba.dataset.alvo).classList.add("ativo");
  });
});

// ---------- IMC ----------
function classificarIMC(imc) {
  if (imc < 18.5) return "Abaixo do peso";
  if (imc < 25) return "Peso normal";
  if (imc < 30) return "Sobrepeso";
  if (imc < 35) return "Obesidade grau I";
  if (imc < 40) return "Obesidade grau II";
  return "Obesidade grau III";
}

document.getElementById("form-imc").addEventListener("submit", (e) => {
  e.preventDefault();
  const saida = document.getElementById("res-imc");
  const peso = numero("imc-peso");
  const alturaM = numero("imc-altura") / 100;

  if (!(peso > 0) || !(alturaM > 0)) {
    return mostrarErro(saida, "Informe peso e altura maiores que zero.");
  }

  const imc = peso / (alturaM * alturaM);
  saida.innerHTML = `
    <div class="cartao">
      <p class="valor">${imc.toFixed(1).replace(".", ",")}</p>
      <p>${classificarIMC(imc)}</p>
    </div>`;
});

// ---------- Taxa metabólica basal (Mifflin-St Jeor) ----------
document.getElementById("form-tmb").addEventListener("submit", (e) => {
  e.preventDefault();
  const saida = document.getElementById("res-tmb");
  const sexo = document.getElementById("tmb-sexo").value;
  const idade = numero("tmb-idade");
  const peso = numero("tmb-peso");
  const altura = numero("tmb-altura");
  const fator = parseFloat(document.getElementById("tmb-atividade").value);

  if (!(idade > 0) || !(peso > 0) || !(altura > 0)) {
    return mostrarErro(saida, "Preencha idade, peso e altura com valores válidos.");
  }

  const base = 10 * peso + 6.25 * altura - 5 * idade;
  const tmb = sexo === "m" ? base + 5 : base - 161;
  const total = tmb * fator;

  saida.innerHTML = `
    <div class="cartao">
      <p class="valor">${Math.round(tmb)} kcal/dia</p>
      <p>Energia que o corpo gasta em repouso.</p>
    </div>
    <div class="cartao" style="margin-top:10px">
      <p class="valor">${Math.round(total)} kcal/dia</p>
      <p>Gasto diário estimado com o nível de atividade escolhido.</p>
    </div>`;
});

// ---------- Salário líquido ----------
// Tabelas de 2026. Confira os valores atuais em gov.br se necessário.
const FAIXAS_INSS = [
  { ate: 1621.0, aliquota: 0.075 },
  { ate: 2902.84, aliquota: 0.09 },
  { ate: 4354.27, aliquota: 0.12 },
  { ate: 8475.55, aliquota: 0.14 },
];

const FAIXAS_IR = [
  { ate: 2428.8, aliquota: 0, deducao: 0 },
  { ate: 2826.65, aliquota: 0.075, deducao: 182.16 },
  { ate: 3751.05, aliquota: 0.15, deducao: 394.16 },
  { ate: 4664.68, aliquota: 0.225, deducao: 675.49 },
  { ate: Infinity, aliquota: 0.275, deducao: 908.73 },
];

const DEDUCAO_DEPENDENTE = 189.59;

// INSS progressivo: cada faixa é cobrada só sobre a parte que cai nela.
function calcularINSS(bruto) {
  let desconto = 0;
  let faixaAnterior = 0;
  for (const faixa of FAIXAS_INSS) {
    if (bruto > faixaAnterior) {
      const parte = Math.min(bruto, faixa.ate) - faixaAnterior;
      desconto += parte * faixa.aliquota;
    }
    faixaAnterior = faixa.ate;
  }
  return desconto;
}

function calcularIR(bruto, inss, dependentes) {
  const base = bruto - inss - dependentes * DEDUCAO_DEPENDENTE;
  if (base <= 0) return 0;

  const faixa = FAIXAS_IR.find((f) => base <= f.ate);
  let imposto = Math.max(base * faixa.aliquota - faixa.deducao, 0);

  // Redutor de 2026: isenção até R$ 5.000 e desconto gradual até R$ 7.350.
  if (bruto <= 5000) {
    imposto = 0;
  } else if (bruto <= 7350) {
    const redutor = 978.62 - 0.133145 * bruto;
    imposto = Math.max(imposto - redutor, 0);
  }
  return imposto;
}

document.getElementById("form-salario").addEventListener("submit", (e) => {
  e.preventDefault();
  const saida = document.getElementById("res-salario");
  const bruto = numero("sal-bruto");
  const dependentes = parseInt(document.getElementById("sal-dep").value, 10) || 0;
  const outros = numero("sal-outros") || 0;

  if (!(bruto > 0)) {
    return mostrarErro(saida, "Informe um salário bruto maior que zero.");
  }

  const inss = calcularINSS(bruto);
  const ir = calcularIR(bruto, inss, dependentes);
  const liquido = bruto - inss - ir - outros;

  saida.innerHTML = `
    <table>
      <tr><td>Salário bruto</td><td>${moeda(bruto)}</td></tr>
      <tr><td>INSS</td><td>- ${moeda(inss)}</td></tr>
      <tr><td>Imposto de Renda</td><td>- ${moeda(ir)}</td></tr>
      <tr><td>Outros descontos</td><td>- ${moeda(outros)}</td></tr>
      <tr class="total"><td>Salário líquido</td><td>${moeda(liquido)}</td></tr>
    </table>`;
});