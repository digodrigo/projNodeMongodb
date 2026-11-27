import './config/env.js';
import express from 'express';
import cors from 'cors';
import { MongoClient, ObjectId } from 'mongodb';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import verificarToken from './middleware/verificarToken.js';
import criarRotasTarefas from './routes/tarefas.js';


const app = express();
const port = 3000;


// Reutiliza o cliente MongoDB nas rotas; a conexão é configurada por variáveis de ambiente.
const client = new MongoClient(process.env.MONGO_URI, {serverSelectionTimeoutMS: 5000, connectTimeoutMS: 10000, socketTimeoutMS: 45000, maxPoolSize: 10, wtimeoutMS: 2500, retryWrites: true});

// Habilita CORS e transforma corpos JSON em req.body antes das rotas.
app.use(cors());
app.use(express.json());
app.use('/tarefas', verificarToken, criarRotasTarefas(client));

// Inicia o servidor HTTP na porta definida acima.
app.listen(port, () => {
    console.log(`🚀 Servidor rodando com Express na porta ${port}`);
});

// Autentica o usuário pelo e-mail e compara o hash da senha recebida com o armazenado.
app.post('/Login', async (req, res) => {
    try {
        const { email, senha } = req.body;

        await client.connect();
        const db = client.db('projs');
        const colecao = db.collection('projFinanceiro');

        const usuario = await colecao.findOne({ email: email });
        if (!usuario) {
            return res.status(401).json({ mensagem: "E-mail ou senha inválidos!" });
        }

        // Recupera o salt do cadastro para derivar novamente o hash da senha informada.
        const [saltDoBanco, hashDoBanco] = usuario.senha.split(':');

        const hashTeste = crypto.scryptSync(senha, saltDoBanco, 64).toString('hex');

        if (hashTeste !== hashDoBanco) {
            return res.status(401).json({ mensagem: "E-mail ou senha inválidos!" });
        }

        // Assina a identidade do usuário com validade de 5000 segundos para requisições posteriores.
        const token = jwt.sign({
            id: usuario._id,
            email: usuario.email
        }, process.env.JWT_SECRET, { expiresIn: '5000s' });

        res.status(200).json({
            token: token,
            mensagem: "Login realizado com sucesso!"
        });
    } catch (erro) {
        console.error('Erro na consulta:', erro);
        res.status(500).json({ erro: 'Erro ao buscar dados no banco' });
    }
});

// Cria o usuário armazenando salt e hash, sem guardar a senha original.
app.post('/cadastrar', async (req, res) => {
    try {
        const { email, nome, senha } = req.body;
        if (!email || !senha) {
            return res.status(400).json({ erro: 'Email e senha são obrigatórios' });
        }

        await client.connect();
        const db = client.db('projs');
        const colecao = db.collection('projFinanceiro');

        // O salt aleatório faz senhas iguais produzirem hashes diferentes entre usuários.
        const salt = crypto.randomBytes(16).toString('hex');
        const hash = crypto.scryptSync(senha, salt, 64).toString('hex');
        const senhaSegura = `${salt}:${hash}`;

        const dados = await colecao.insertOne({
            email,
            nome,
            senha: senhaSegura,
            dataCadastro: new Date()
        });

        res.status(201).json({ mensagem: 'Cadastro realizado com sucesso' });

    } catch (erro) {
        console.error('Erro na consulta:', erro);
        res.status(500).json({ erro: 'Erro ao buscar dados no banco' });
    }
});

// O middleware valida o token e fornece req.usuario.id para consultar o usuário autenticado.
app.get('/dashboard', verificarToken, async (req, res) => {
    try {
        await client.connect();
        const db = client.db('projs');
        const colecao = db.collection('projFinanceiro');

        const usuario = await colecao.findOne(
            { _id: new ObjectId(req.usuario.id) },
            { projection: { senha: 0 } }
        );
        if (!usuario) {
            return res.status(404).json({ mensagem: "Usuário não encontrado!" });
        }

        // Retorna os dados do usuário, incluindo admin, sem expor o hash da senha.
        res.status(200).json({ usuario });
    } catch (err) {
        console.error('Erro ao consultar o dashboard:', err);

        return res.status(500).json({
            codigo: 'ERRO_INTERNO',
            mensagem: 'Erro ao buscar os dados do usuário.'
        });
    }
});

// Acrescenta a despesa ao array compras do usuário autenticado com o operador $push.
app.post('/Adicionar', verificarToken, async (req, res) => {
    try {

        const { categoria, compra, valor, data } = req.body;

        await client.connect();

        const db = client.db('projs');
        const colecao = db.collection('projFinanceiro');

        const novoGasto = {
            _id: new ObjectId(),
            categoria,
            compra,
            valor: Number(valor),
            data
        };

        const resultado = await colecao.updateOne(
            { _id: new ObjectId(req.usuario.id) },
            { $push: { compras: novoGasto } }
        );

        if (resultado.matchedCount === 0) {
            return res.status(404).json({
                codigo: 'USUARIO_NAO_ENCONTRADO',
                mensagem: 'Usuário não encontrado!'
            });
        }

        res.status(201).json({ mensagem: 'Gasto adicionado com sucesso' });

    } catch (erro) {
        console.error('Erro na consulta:', erro);
        return res.status(500).json({
            codigo: 'ERRO_INTERNO',
            mensagem: 'Erro interno ao adicionar gasto.'
        });
    }
});

// Busca a compra pelo ID da URL dentro do usuário autenticado.
// O $ posicional atualiza somente o elemento de compras correspondente ao filtro.
app.put('/Editar/:id', verificarToken, async (req, res) => {
    try {
        const { categoria, compra, valor, data } = req.body;

        await client.connect();
        const db = client.db('projs');
        const colecao = db.collection('projFinanceiro');

        const gastoId = new ObjectId(req.params.id);

        const resultado = await colecao.updateOne(
            { 
                _id: new ObjectId(req.usuario.id), 
                "compras._id": gastoId },
            { 
                $set: { 
                    "compras.$.categoria": categoria, 
                    "compras.$.compra": compra, 
                    "compras.$.valor": Number(valor), 
                    "compras.$.data": data 
                } }
        );

        res.status(201).json({ mensagem: 'Gasto editado com sucesso' });
    } catch (erro) {
        console.error('Erro ao editar gasto:', erro);

        return res.status(500).json({
            codigo: 'ERRO_INTERNO',
            mensagem: 'Erro interno ao editar gasto.'
        });
    }
});

app.delete('/deletar/:id', verificarToken, async (req, res) => {
    try {
        const gastoId = new ObjectId(req.params.id);

        await client.connect();
        const db = client.db('projs');
        const colecao = db.collection('projFinanceiro');

        const resultado = await colecao.updateOne(
            { _id: new ObjectId(req.usuario.id) },
            { $pull: { compras: { _id: gastoId } } }
        );

        if (resultado.modifiedCount === 0) {
            return res.status(404).json({
                codigo: 'GASTO_NAO_ENCONTRADO',
                mensagem: 'Gasto não encontrado!'
            });
        }

        res.status(200).json({ mensagem: 'Gasto deletado com sucesso' });

    } catch (erro) {
        console.error('Erro ao deletar gasto:', erro);
        return res.status(500).json({
            codigo: 'ERRO_INTERNO',
            mensagem: 'Erro interno ao deletar gasto.'
        });
    }
});
