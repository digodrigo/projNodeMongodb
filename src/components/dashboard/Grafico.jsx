
import Chart from 'chart.js/auto';
import { useEffect, useRef } from 'react';

function Grafico({ arrayGastos = [], mesSelecionado, ano }) {
    // Guarda a referência ao canvas real; o Chart.js desenha nele sem usar um estado React.
    const chartRef = useRef(null);

    // Cria o gráfico depois que o canvas existe e o recria quando as dependências mudam.
    useEffect(() => {
        if (!chartRef.current) return;  

        console.log('arrayGastos:', arrayGastos);
        console.log('mesSelecionado:', mesSelecionado);
        console.log('ano:', ano);

        // Os contadores começam em zero a cada cálculo para não acumular resultados de outros períodos.
        const categorias = {
            Lazer: 0,
            Mercado: 0,
            Transporte: 0,
            Outros: 0
        };

        // Considera somente compras cujo ano e mês coincidem com os seletores.
        for (let i = 0; i < arrayGastos.length; i++) {
            if(Number(arrayGastos[i].data.split('-')[0]) === ano && Number(arrayGastos[i].data.split('-')[1]) === mesSelecionado) {
                const categoria = arrayGastos[i].categoria;

                if (Object.hasOwn(categorias, categoria)) {
                    // Incrementa a quantidade de compras dessa categoria, não a soma dos valores.
                    categorias[categoria]++;
                    console.log({
                        data: arrayGastos[i].data,
                        categoria,
                        quantidadeAcumulada: categorias[categoria]
                    });
                }
            }
        }

        // A ordem dos números em data deve corresponder à ordem das categorias em labels.
        const grafico = new Chart(chartRef.current, {
            type: 'doughnut',
            data: {
                labels: ['Lazer', 'Mercado', 'Transporte', 'Outros'],
                datasets: [{
                    label: 'Quantidade de gastos',
                    data: [
                        categorias.Lazer,
                        categorias.Mercado,
                        categorias.Transporte,
                        categorias.Outros
                    ],
                    backgroundColor: [
                        '#4e79a7',
                        '#f28e2b',
                        '#59a14f',
                        '#e15759'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });

        // Libera a instância anterior antes de reutilizar o canvas ou desmontar o componente.
        return () => {
            grafico.destroy();
        };
    // PENDÊNCIA: ano também é usado no cálculo e precisa entrar nas dependências para atualizar ao trocar só o ano.
    }, [arrayGastos, mesSelecionado]);

    return (
        <div style={{ height: '400px', position: 'relative' }}>
            <canvas ref={chartRef}></canvas>
        </div>
    );
}

export default Grafico;
