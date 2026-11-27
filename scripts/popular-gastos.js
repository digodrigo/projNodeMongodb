import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { MongoClient, ObjectId } from 'mongodb';

// Sem --aplicar, apenas prepara e verifica os exemplos, sem conectar ao banco.
const argumentos = process.argv.slice(2);
const email = argumentos.find((valor) => valor.startsWith('--email='))?.slice(8);
const ano = Number(argumentos.find((valor) => valor.startsWith('--ano='))?.slice(6));
const aplicar = argumentos.includes('--aplicar');
if (!email || !Number.isInteger(ano) || ano < 2000 || ano > 2100) {
    console.error('Uso: node scripts/popular-gastos.js --email=conta --ano=2026 [--aplicar]');
    process.exit(1);
}

const modelos = [
    ['Mercado', 'Compras de supermercado', 18500],
    ['Transporte', 'Combustível', 12000],
    ['Lazer', 'Cinema', 4200],
    ['Mercado', 'Feira de frutas e legumes', 6800],
    ['Outros', 'Material de escritório', 3500],
    ['Transporte', 'Transporte por aplicativo', 2700],
    ['Lazer', 'Jantar com amigos', 9500],
    ['Mercado', 'Padaria', 2300],
    ['Outros', 'Produtos de higiene', 5400],
    ['Lazer', 'Passeio de fim de semana', 7800],
];

const compras = [];
for (let mes = 1; mes <= 12; mes++) {
    for (const [indice, [categoria, compra, baseCentavos]] of modelos.entries()) {
        // Usa centavos na geração e dias até 28 para funcionar também em fevereiro.
        const dia = 1 + ((indice * 3 + mes) % 28);
        const centavos = baseCentavos + ((mes * 791 + indice * 337) % 8500);
        // IDs estáveis evitam duplicar estes exemplos ao executar novamente para a mesma conta/ano.
        const id = createHash('sha256').update(`exemplos-gastos-v1:${email}:${ano}:${mes}:${indice}`).digest('hex').slice(0, 24);
        compras.push({
            _id: new ObjectId(id),
            categoria,
            compra,
            valor: centavos / 100,
            data: `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`,
        });
    }
}

console.log(JSON.stringify({ ano, quantidade: compras.length, porMes: 10, categorias: [...new Set(compras.map((item) => item.categoria))], aplicar }));
if (aplicar) {
    dotenv.config({ path: fileURLToPath(new URL('../server/.env', import.meta.url)), quiet: true });
    const client = new MongoClient(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    try {
        await client.connect();
        const colecao = client.db('projs').collection('projFinanceiro');
        const usuario = await colecao.findOne({ email }, { projection: { _id: 1, compras: 1 } });
        if (!usuario) throw new Error('CONTA_NAO_ENCONTRADA');
        if (usuario.compras !== undefined && !Array.isArray(usuario.compras)) throw new Error('COMPRAS_NAO_E_ARRAY');
        const antes = usuario.compras?.length ?? 0;
        // Cada inclusão verifica o ID no mesmo update; as despesas existentes são preservadas.
        const resultado = await colecao.bulkWrite(compras.map((item) => ({ updateOne: {
            filter: { _id: usuario._id, 'compras._id': { $ne: item._id } },
            update: { $push: { compras: item } },
        } })));
        const depois = await colecao.findOne({ _id: usuario._id }, { projection: { compras: 1 } });
        const idsEsperados = new Set(compras.map((item) => item._id.toHexString()));
        const exemplos = depois.compras.filter((item) => idsEsperados.has(item._id.toHexString()));
        const porMes = {};
        for (const item of exemplos) porMes[item.data.slice(0, 7)] = (porMes[item.data.slice(0, 7)] ?? 0) + 1;
        if (exemplos.length !== 120 || Object.values(porMes).some((total) => total !== 10)) throw new Error('VERIFICACAO_INCOMPLETA');
        console.log(JSON.stringify({ inseridos: resultado.modifiedCount, totalAntes: antes, totalDepois: depois.compras.length, porMes }));
    } catch (erro) {
        // Evita imprimir URI, credenciais ou documentos do usuário em mensagens de conexão.
        const motivos = ['CONTA_NAO_ENCONTRADA', 'COMPRAS_NAO_E_ARRAY', 'VERIFICACAO_INCOMPLETA'];
        console.error(motivos.includes(erro.message) ? erro.message : `Falha de banco (${erro.name}).`);
        process.exitCode = 1;
    } finally {
        await client.close();
    }
}
