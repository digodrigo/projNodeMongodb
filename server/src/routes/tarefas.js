import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { tarefas } from '../../../shared/tarefas.js';

export default function criarRotasTarefas(client) {
    const router = Router();
    // Consulta a permissão atual no banco; não confia em campos enviados pelo navegador.
    router.use(async (req, res, next) => {
        try {
            const usuario = await client.db('projs').collection('projFinanceiro').findOne(
                { _id: new ObjectId(req.usuario.id), admin: true }, { projection: { _id: 1 } }
            );
            if (!usuario) return res.status(403).json({ mensagem: 'Acesso restrito a administradores.' });
            next();
        } catch {
            res.status(500).json({ mensagem: 'Não foi possível verificar a permissão.' });
        }
    });

    // Combina o catálogo versionado com as escolhas salvas; sem registro, usa o status inicial.
    router.get('/', async (req, res) => {
        try {
            const documento = await client.db('projs').collection('tarefasProjeto').findOne({ _id: 'dashboard-financeiro' });
            res.json({ tarefas: tarefas.map((tarefa) => ({ ...tarefa, concluida: documento?.estados?.[tarefa.id] ?? tarefa.concluidaInicial })) });
        } catch {
            res.status(500).json({ mensagem: 'Não foi possível carregar as tarefas.' });
        }
    });

    // Aceita apenas IDs do catálogo e booleanos para impedir alterações em campos arbitrários.
    router.patch('/:id', async (req, res) => {
        const tarefa = tarefas.find((item) => item.id === req.params.id);
        if (!tarefa) return res.status(404).json({ mensagem: 'Tarefa não encontrada.' });
        if (typeof req.body?.concluida !== 'boolean') return res.status(400).json({ mensagem: 'Informe um status válido.' });
        try {
            // Atualiza só o status dessa tarefa; upsert cria o documento no primeiro salvamento.
            await client.db('projs').collection('tarefasProjeto').updateOne(
                { _id: 'dashboard-financeiro' },
                { $set: { [`estados.${tarefa.id}`]: req.body.concluida } }, { upsert: true }
            );
            res.json({ id: tarefa.id, concluida: req.body.concluida });
        } catch {
            res.status(500).json({ mensagem: 'Não foi possível salvar a tarefa.' });
        }
    });
    return router;
}
