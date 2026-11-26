// Função de cálculo sem acesso ao DOM ou à API; hoje pode ser informado para verificar outros períodos.
export function calcularIndicadores(gastos, ano, mes, hoje = new Date()) {
    // Separa AAAA-MM-DD em números, evitando conversões de fuso horário para selecionar o período.
    function filtrar(anoAlvo, mesAlvo, diaLimite = 31) {
        return gastos.filter((gasto) => {
            const [anoGasto, mesGasto, diaGasto] = gasto.data.split('-').map(Number);
            return anoGasto === anoAlvo && mesGasto === mesAlvo && diaGasto <= diaLimite;
        });
    }

    // reduce acumula os valores a partir de zero; Number também aceita valores recebidos como texto.
    const somar = (lista) => lista.reduce((total, gasto) => total + Number(gasto.valor), 0);
    const gastosDoMes = filtrar(ano, mes);
    const totalDoMes = somar(gastosDoMes);
    // Map associa cada categoria ao total em reais; ?? 0 inicia a soma quando a categoria ainda não existe.
    const categorias = new Map();
    for (const gasto of gastosDoMes) {
        categorias.set(gasto.categoria, (categorias.get(gasto.categoria) ?? 0) + Number(gasto.valor));
    }
    // Transforma o Map em pares [categoria, total] e escolhe o maior total. Em empate, mantém o primeiro.
    const maiorCategoria = [...categorias.entries()].sort((a, b) => b[1] - a[1])[0];

    // Date usa meses de 0 a 11: mes - 2 aponta para o mês anterior e também resolve a virada do ano.
    const anterior = new Date(ano, mes - 2, 1);
    const anoAnterior = anterior.getFullYear();
    const mesAnterior = anterior.getMonth() + 1;
    const ehMesAtual = ano === hoje.getFullYear() && mes === hoje.getMonth() + 1;
    // Dia zero do mês seguinte corresponde ao último dia do mês anterior, inclusive em anos bissextos.
    const ultimoDiaAnterior = new Date(anoAnterior, mesAnterior, 0).getDate();
    // No mês atual, compara até hoje, limitando o outro período ao último dia que ele possui.
    const limiteAnterior = ehMesAtual ? Math.min(hoje.getDate(), ultimoDiaAnterior) : 31;
    const totalAnterior = somar(filtrar(anoAnterior, mesAnterior, limiteAnterior));
    const totalComparado = ehMesAtual ? somar(filtrar(ano, mes, hoje.getDate())) : totalDoMes;

    // Retorna os dados dos cartões. ?. permite mês vazio; null evita dividir por zero na variação.
    return {
        totalDoMes,
        nomeCategoria: maiorCategoria?.[0],
        valorCategoria: maiorCategoria?.[1] ?? 0,
        percentualCategoria: totalDoMes > 0 ? ((maiorCategoria?.[1] ?? 0) / totalDoMes) * 100 : 0,
        variacao: totalAnterior > 0 ? ((totalComparado - totalAnterior) / totalAnterior) * 100 : null,
        ehMesAtual,
        limiteAnterior,
        diferenca: totalComparado - totalAnterior,
    };
}
