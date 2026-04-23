import Fastify from 'fastify';
import cors from '@fastify/cors';
import pg from 'pg';
import * as dotenv from 'dotenv' 

dotenv.config()

const server = Fastify();
const { Pool } = pg;



// const db = new Pool({
//     user: 'postgres',
//     password: 'senai',
//     host: 'localhost',
//     port: 5432,
//     database: 'familia'
// });

const poll = new ({
    connectionString: process.env.url_bd,
    ssl: {
        rejectUnauthorized: false
    }
})


server.post('/formularios', async (request, reply) => {
    const { nome } = request.body;
    const result = await db.query(
        'INSERT INTO formularios (nome) VALUES ($1) RETURNING *',
        [nome]
    );
    return reply.code(201).send(result.rows[0]);
});

server.post('/questoes', async (request, reply) => {
    const { formulario_id, enunciado, a, b, c, d, correta } = request.body;
    const result = await db.query(
        'INSERT INTO questoes (formulario_id, enunciado, alternativa_a, alternativa_b, alternativa_c, alternativa_d, resposta_correta) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
        [formulario_id, enunciado, a, b, c, d, correta.toUpperCase()]
    );
    return reply.code(201).send(result.rows[0]);
});

server.get('/formularios/:id/questoes', async (request, reply) => {
    const { id } = request.params;
    const result = await db.query(
        'SELECT id, enunciado, alternativa_a, alternativa_b, alternativa_c, alternativa_d FROM questoes WHERE formulario_id = $1',
        [id]
    );
    return result.rows;
});

server.post('/tentativas', async (request, reply) => {
    const { formulario_id, nome_pai, respostas } = request.body;

    const questoesDb = await db.query(
        'SELECT id, resposta_correta FROM questoes WHERE formulario_id = $1',
        [formulario_id]
    );

    let acertos = 0;
    questoesDb.rows.forEach(questao => {
        const respostaPai = respostas.find(r => r.questao_id === questao.id);
        if (respostaPai && respostaPai.escolha.toUpperCase() === questao.resposta_correta) {
            acertos++;
        }
    });

    const result = await db.query(
        'INSERT INTO tentativas (formulario_id, nome_pai, pontuacao) VALUES ($1, $2, $3) RETURNING *',
        [formulario_id, nome_pai, acertos]
    );

    return reply.code(201).send(result.rows[0]);
});

server.get('/formularios/:id/ranking', async (request, reply) => {
    const { id } = request.params;
    const result = await db.query(
        'SELECT nome_pai, pontuacao FROM tentativas WHERE formulario_id = $1 ORDER BY pontuacao DESC, nome_pai ASC',
        [id]
    );
    return result.rows;
});

server.listen({ port: 3000 }, (err) => {
    if (err) {
        process.exit(1);
    }
    console.log('Servidor rodando em http://localhost:3000');
});