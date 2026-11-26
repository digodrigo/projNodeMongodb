import jwt from 'jsonwebtoken';
import '../config/env.js';



// Executado antes das rotas protegidas; somente libera o acesso após validar o JWT.
function verificarToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
        return res.status(401).json({
            codigo: 'TOKEN_NAO_FORNECIDO',
            mensagem: 'Token não fornecido!'
        });
    }

    // Espera Authorization: Bearer <token> e extrai a segunda parte do cabeçalho.
    const token = authHeader.split(' ')[1];

    try {
        // Confere assinatura e expiração; falhas geram exceções tratadas no catch.
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Entrega a identidade verificada à rota e next() continua o processamento.
        req.usuario = decoded;

        next();

    } catch (erro) {
        // Distingue sessão expirada, token inválido e erro interno para o frontend tratar a resposta.
        if (erro.name === 'TokenExpiredError') {
            return res.status(401).json({
                codigo: 'TOKEN_EXPIRADO',
                mensagem: 'Sua sessão expirou!'
            });
        }

        if (erro.name === 'JsonWebTokenError') {
            return res.status(401).json({
                codigo: 'TOKEN_INVALIDO',
                mensagem: 'Token inválido!'
            });
        }

        return res.status(500).json({
            codigo: 'ERRO_AUTENTICACAO',
            mensagem: 'Erro ao verificar autenticação.'
        });
    }
}

export default verificarToken;