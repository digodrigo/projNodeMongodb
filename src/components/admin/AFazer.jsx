import { useEffect, useState } from 'react';
import './AFazer.scss';

export default function AFazer() {
    // Separa dados, carregamento, falhas e salvamento para dar retorno sem bloquear a página.
    const [tarefas, setTarefas] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [salvando, setSalvando] = useState(null);
    const [aviso, setAviso] = useState('');
    const [tentativa, setTentativa] = useState(0);

    // O status pertence ao projeto e é compartilhado entre administradores.
    useEffect(() => {
        // Cancela a consulta ao sair da seção, evitando atualizar uma tela desmontada.
        const controle = new AbortController();
        async function carregar() {
            try {
                const resposta = await fetch('http://localhost:3000/tarefas', {
                    headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
                    signal: controle.signal,
                });
                if (!resposta.headers.get('content-type')?.includes('application/json')) throw new Error('Reinicie a API para carregar a seção de tarefas.');
                const dados = await resposta.json();
                if (!resposta.ok) throw new Error(dados.mensagem ?? 'Não foi possível carregar as tarefas.');
                setTarefas(dados.tarefas);
            } catch (falha) {
                if (!controle.signal.aborted) setErro(falha.message);
            } finally {
                if (!controle.signal.aborted) setCarregando(false);
            }
        }
        carregar();
        return () => controle.abort();
    }, [tentativa]);

    // Envia somente ID e status; a API verifica a permissão e confirma a gravação antes de mudar a tela.
    async function alterarStatus(tarefa) {
        if (salvando) return;
        setSalvando(tarefa.id);
        setErro('');
        setAviso('');
        try {
            const resposta = await fetch('http://localhost:3000/tarefas/' + tarefa.id, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('token') },
                body: JSON.stringify({ concluida: !tarefa.concluida }),
            });
            if (!resposta.headers.get('content-type')?.includes('application/json')) throw new Error('A API não retornou uma resposta válida.');
            const dados = await resposta.json();
            if (!resposta.ok) throw new Error(dados.mensagem ?? 'Não foi possível salvar.');
            // Só altera a interface após a confirmação do banco.
            setTarefas((anteriores) => anteriores.map((item) => item.id === dados.id ? { ...item, concluida: dados.concluida } : item));
            setAviso(dados.concluida ? 'Tarefa marcada como concluída.' : 'Tarefa reaberta.');
        } catch (falha) {
            setErro(falha.message);
        } finally {
            setSalvando(null);
        }
    }

    // O resumo acompanha os estados recebidos do servidor, inclusive tarefas reabertas.
    const concluidas = tarefas.filter((tarefa) => tarefa.concluida).length;
    const grupos = [...new Set(tarefas.map((tarefa) => tarefa.grupo))];
    return (
        <section className="container pb-4 afazer" aria-labelledby="afazer-titulo">
            <header className="afazer-cabecalho">
                <div><h1 id="afazer-titulo">A fazer</h1><p>Abra uma tarefa para consultar os detalhes e atualizar seu status.</p></div>
                {!carregando && <span className="afazer-resumo">{tarefas.length - concluidas} pendências · {concluidas} concluídos</span>}
            </header>
            <p className="afazer-nota">Progresso compartilhado entre administradores e salvo no projeto.</p>
            {carregando && <p role="status">Carregando tarefas…</p>}
            {erro && <div role="alert" className="afazer-erro">{erro} <button className="btn btn-sm btn-outline-primary" onClick={() => { setErro(''); setCarregando(true); setTentativa((valor) => valor + 1); }}>Tentar novamente</button></div>}
            <p role="status" className="afazer-aviso">{aviso}</p>
            <div className="afazer-grupos">
                {grupos.map((grupo) => (
                    <section className="theme-card border p-3" key={grupo} aria-label={grupo}>
                        <h2>{grupo}</h2>
                        <ul>{tarefas.filter((tarefa) => tarefa.grupo === grupo).map((tarefa) => (
                            <li key={tarefa.id}>
                                <details className="afazer-tarefa">
                                    <summary><span className="afazer-status">{tarefa.concluida ? 'Concluído' : 'Pendente'}</span><span>{tarefa.titulo}</span></summary>
                                    <div className="afazer-detalhes">
                                        <h3>O que fazer</h3><p>{tarefa.descricao}</p>
                                        <h3>Como verificar</h3><p>{tarefa.criterio}</p>
                                        <button className="btn btn-sm btn-outline-primary" disabled={salvando !== null} onClick={() => alterarStatus(tarefa)}>
                                            {salvando === tarefa.id ? 'Salvando…' : tarefa.concluida ? 'Reabrir tarefa' : 'Marcar como concluída'}
                                        </button>
                                    </div>
                                </details>
                            </li>
                        ))}</ul>
                    </section>
                ))}
            </div>
        </section>
    );
}
