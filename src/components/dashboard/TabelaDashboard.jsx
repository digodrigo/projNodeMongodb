import { useEffect, useState } from 'react';
import Paginacao from './Paginacao.jsx';

function TabelaDashboard({ arrayGastos = [], mesSelecionado, ano, onExcluir }) {
    // Guarda a coluna/direção de ordenação e a página solicitada pelo usuário.
    const [filtro, setFiltro] = useState({
        coluna: null,
        crescente: true
    });

    const [paginaAtual, setPaginaAtual] = useState(1);
    // Mantém o bloqueio durante a requisição e identifica a linha animada após o sucesso.
    const [idExcluindo, setIdExcluindo] = useState(null);
    const [idRemovendo, setIdRemovendo] = useState(null);

    const gastosPorPagina = 5;
    // A lista acompanha os dados da API, sem depender de um clique para aparecer.
    // Copia o array antes de ordenar: sort modifica o array e não deve alterar as props recebidas.
    const gastoExibido = [];

    for (let i = 0; i < arrayGastos.length; i++) {
        if (Number(arrayGastos[i].data.split('-')[0]) === ano && Number(arrayGastos[i].data.split('-')[1]) === mesSelecionado) {
            gastoExibido.push(arrayGastos[i]);
            console.log("teste Tabela", gastoExibido);
        }
    }

    if (filtro.coluna) {
        gastoExibido.sort((a, b) => {
            if (a[filtro.coluna] > b[filtro.coluna]) return filtro.crescente ? -1 : 1;
            if (a[filtro.coluna] < b[filtro.coluna]) return filtro.crescente ? 1 : -1;
            return 0;
        });
    }

    // Limita a página exibida ao intervalo válido, inclusive quando a lista fica vazia ou diminui.
    const totalPaginas = Math.ceil(gastoExibido.length / gastosPorPagina);
    const paginaExibida = Math.min(paginaAtual, Math.max(1, totalPaginas));

    // Converte o número da página em um intervalo de índices; slice não inclui o índice final.
    const indiceInicial = (paginaExibida - 1) * gastosPorPagina;
    const indiceFinal = indiceInicial + gastosPorPagina;

    const gastosExibidos = gastoExibido.slice(
        indiceInicial,
        indiceFinal
    );

    async function handleDelete(gasto) {
        if (idExcluindo !== null) return;
        setIdExcluindo(gasto._id);
        try {
            const token = localStorage.getItem('token');
            const tryDeletar = await fetch(`http://localhost:3000/deletar/${gasto._id}`, {
                method:"DELETE",
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });
            // Uma resposta HTML (por exemplo, rota ausente) não pode ser interpretada como JSON.
            const tipoConteudo = tryDeletar.headers.get('content-type') ?? '';
            if (!tipoConteudo.includes('application/json')) {
                throw new Error(`A API retornou HTTP ${tryDeletar.status} sem JSON. Confira se o backend na porta 3000 foi reiniciado e possui a rota DELETE /deletar/:id.`);
            }
            const result = await tryDeletar.json();
            if (!tryDeletar.ok) {
                if (tryDeletar.status === 401) {
                    localStorage.removeItem('token');
                }
                throw new Error(result.mensagem ?? result.erro ?? `Erro HTTP ${tryDeletar.status}`);
            }
            // Anima apenas após a API confirmar. O prazo também funciona se a linha sair de vista
            // por troca de mês/página, sem depender do evento de animação do elemento.
            setIdRemovendo(gasto._id);
            await new Promise((resolve) => setTimeout(resolve, 180));
            onExcluir(gasto._id);
        } catch (error) {
            console.error('Erro ao excluir despesa:', error);
            alert(error.message);
        } finally {
            setIdRemovendo(null);
            setIdExcluindo(null);
        }
    }


    // Experimento de filtro por mês/ano: monta uma lista local e imprime as compras no console.
    // PENDÊNCIA: gastoExibido1 não é usado no JSX, então este efeito ainda não filtra a tabela.
    useEffect(() => {
        console.log('arrayGastos:', arrayGastos);
        console.log('mesSelecionado:', mesSelecionado);
        console.log('ano:', ano);


    }, [arrayGastos, mesSelecionado, ano]);
    // PENDÊNCIA: o JSX chama handleFiltro e handleEdit, mas eles ainda não foram definidos ou recebidos aqui.
    return (
        <>
            <table className="table theme-table">
                <thead>
                    <tr>
                        <th scope='col' className="text-start" onClick={() => handleFiltro('id')}>#</th>
                        <th scope='col' className="text-start" onClick={() => handleFiltro('categoria')}>
                            Categoria{filtro.coluna === 'categoria' ? (filtro.crescente ? (<i class="bi bi-arrow-bar-down"></i>) : (<i class="bi bi-arrow-bar-up"></i>)) : null}
                        </th>
                        <th scope='col' className="text-start" onClick={() => handleFiltro('compra')}>
                            Compra{filtro.coluna === 'compra' ? (filtro.crescente ? (<i class="bi bi-arrow-bar-down"></i>) : (<i class="bi bi-arrow-bar-up"></i>)) : null}
                        </th>
                        <th scope='col' className="text-start" onClick={() => handleFiltro('valor')}>
                            Valor{filtro.coluna === 'valor' ? (filtro.crescente ? (<i class="bi bi-arrow-bar-down"></i>) : (<i class="bi bi-arrow-bar-up"></i>)) : null}
                        </th>
                        <th scope='col' className="text-start" onClick={() => handleFiltro('data')}>
                            Data{filtro.coluna === 'data' ? (filtro.crescente ? (<i class="bi bi-arrow-bar-down"></i>) : (<i class="bi bi-arrow-bar-up"></i>)) : null}
                        </th>
                        <th scope='col' className="text-start">Ações</th>
                    </tr>
                </thead>
                <tbody>
                    {gastosExibidos && gastosExibidos.map((gasto, index) => (
                        <tr key={gasto._id} className={idRemovendo === gasto._id ? 'linha-removendo' : ''}>
                            <td className="text-start">{index + 1}</td>
                            <td className="text-start">{gasto.categoria}</td>
                            <td className="text-start">{gasto.compra}</td>
                            <td className="text-start">R$ {gasto.valor.toFixed(2)}</td>
                            {/* A compra contém uma data sem horário; formatamos sem converter para UTC ou fuso local. */}
                            <td className="text-start">{gasto.data.split('-').reverse().join('/')}</td>
                            <td className="text-start">
                                <button className="btn btn-sm btn-outline-primary me-2" onClick={() => handleEdit(gasto)}>Editar</button>
                                <button
                                    className="btn btn-sm btn-outline-danger"
                                    onClick={() => handleDelete(gasto)}
                                    disabled={idExcluindo !== null}
                                    aria-label={idExcluindo === gasto._id ? 'Excluindo despesa' : `Excluir ${gasto.compra}`}
                                >
                                    <i class="bi bi-trash3-fill"></i>
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <Paginacao
                paginaAtual={paginaExibida}
                totalPaginas={totalPaginas}
                setPaginaAtual={setPaginaAtual}
            />
        </>
    )
}

export default TabelaDashboard;
