const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
const PORT = 3000;

// ─── Middlewares ────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── Conexão com MySQL ───────────────────────────────────────────────────────
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',        
  password: 'MAt080601!',        
  database: 'lumimaint'
});

db.connect((err) => {
  if (err) {
    console.error('❌ Erro ao conectar ao MySQL:', err.message);
    process.exit(1);
  }
  console.log('✅ Conectado ao MySQL com sucesso!');
  criarTabelas();
});

// ─── Criação das tabelas (caso não existam) ──────────────────────────────────
function criarTabelas() {
  const criarEquipamentos = `
    CREATE TABLE IF NOT EXISTS equipamentos (
      id          INT AUTO_INCREMENT PRIMARY KEY,
      nome        VARCHAR(150) NOT NULL,
      tipo        VARCHAR(100) NOT NULL,
      patrimonio  VARCHAR(100) NOT NULL UNIQUE,
      localizacao VARCHAR(150) NOT NULL,
      status      ENUM('Ativo', 'Em manutenção', 'Inativo') NOT NULL DEFAULT 'Ativo',
      criado_em   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const criarChamados = `
    CREATE TABLE IF NOT EXISTS chamados (
      id              INT AUTO_INCREMENT PRIMARY KEY,
      equipamento_id  INT NOT NULL,
      titulo          VARCHAR(200) NOT NULL,
      descricao       TEXT NOT NULL,
      prioridade      ENUM('Baixa', 'Média', 'Alta') NOT NULL DEFAULT 'Média',
      status          ENUM('Pendente', 'Em andamento', 'Finalizado') NOT NULL DEFAULT 'Pendente',
      responsavel     VARCHAR(150) NOT NULL,
      data_abertura   DATE NOT NULL,
      criado_em       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (equipamento_id) REFERENCES equipamentos(id) ON DELETE CASCADE
    )
  `;

  db.query(criarEquipamentos, (err) => {
    if (err) return console.error('❌ Erro ao criar tabela equipamentos:', err.message);
    console.log('📋 Tabela "equipamentos" pronta.');
  });

  db.query(criarChamados, (err) => {
    if (err) return console.error('❌ Erro ao criar tabela chamados:', err.message);
    console.log('📋 Tabela "chamados" pronta.');
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
//  ROTAS — EQUIPAMENTOS
// ═══════════════════════════════════════════════════════════════════════════════

// GET /equipamentos — lista todos
app.get('/equipamentos', (req, res) => {
  const sql = 'SELECT * FROM equipamentos ORDER BY id DESC';

  db.query(sql, (err, results) => {
    if (err) {
      console.error('Erro ao buscar equipamentos:', err.message);
      return res.status(500).json({ erro: 'Erro ao buscar equipamentos.' });
    }
    res.json(results);
  });
});

// POST /equipamentos — cadastra novo
app.post('/equipamentos', (req, res) => {
  const { nome, tipo, patrimonio, localizacao, status } = req.body;

  if (!nome || !tipo || !patrimonio || !localizacao || !status) {
    return res.status(400).json({ erro: 'Todos os campos são obrigatórios.' });
  }

  const sql = `
    INSERT INTO equipamentos (nome, tipo, patrimonio, localizacao, status)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.query(sql, [nome, tipo, patrimonio, localizacao, status], (err, result) => {
    if (err) {
      console.error('Erro ao salvar equipamento:', err.message);

      // Patrimônio duplicado
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ erro: 'Patrimônio já cadastrado.' });
      }

      return res.status(500).json({ erro: 'Erro ao salvar equipamento.' });
    }

    res.status(201).json({ id: result.insertId, mensagem: 'Equipamento cadastrado com sucesso.' });
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
//  ROTAS — CHAMADOS
// ═══════════════════════════════════════════════════════════════════════════════

// GET /chamados — lista todos (com nome do equipamento via JOIN)
app.get('/chamados', (req, res) => {
  const sql = `
    SELECT
      c.id,
      e.nome AS equipamento,
      c.titulo,
      c.descricao,
      c.prioridade,
      c.status,
      c.responsavel,
      c.data_abertura,
      c.criado_em
    FROM chamados c
    INNER JOIN equipamentos e ON c.equipamento_id = e.id
    ORDER BY c.id DESC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error('Erro ao buscar chamados:', err.message);
      return res.status(500).json({ erro: 'Erro ao buscar chamados.' });
    }
    res.json(results);
  });
});

// POST /chamados — abre novo chamado
app.post('/chamados', (req, res) => {
  const { equipamento_id, titulo, descricao, prioridade, status, responsavel, data_abertura } = req.body;

  if (!equipamento_id || !titulo || !descricao || !prioridade || !status || !responsavel || !data_abertura) {
    return res.status(400).json({ erro: 'Todos os campos são obrigatórios.' });
  }

  const sql = `
    INSERT INTO chamados (equipamento_id, titulo, descricao, prioridade, status, responsavel, data_abertura)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(sql, [equipamento_id, titulo, descricao, prioridade, status, responsavel, data_abertura], (err, result) => {
    if (err) {
      console.error('Erro ao salvar chamado:', err.message);
      return res.status(500).json({ erro: 'Erro ao salvar chamado.' });
    }

    res.status(201).json({ id: result.insertId, mensagem: 'Chamado aberto com sucesso.' });
  });
});

// PATCH /chamados/:id/status — atualiza status do chamado
app.patch('/chamados/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const statusValidos = ['Pendente', 'Em andamento', 'Finalizado'];
  if (!statusValidos.includes(status)) {
    return res.status(400).json({ erro: 'Status inválido.' });
  }

  const sql = 'UPDATE chamados SET status = ? WHERE id = ?';

  db.query(sql, [status, id], (err, result) => {
    if (err) {
      console.error('Erro ao atualizar status:', err.message);
      return res.status(500).json({ erro: 'Erro ao atualizar status.' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: 'Chamado não encontrado.' });
    }

    res.json({ mensagem: 'Status atualizado com sucesso.' });
  });
});

// DELETE /chamados/:id — remove chamado
app.delete('/chamados/:id', (req, res) => {
  const { id } = req.params;

  db.query('DELETE FROM chamados WHERE id = ?', [id], (err, result) => {
    if (err) {
      console.error('Erro ao deletar chamado:', err.message);
      return res.status(500).json({ erro: 'Erro ao deletar chamado.' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: 'Chamado não encontrado.' });
    }

    res.json({ mensagem: 'Chamado removido com sucesso.' });
  });
});

// ─── Inicia o servidor ───────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Servidor LumiMaint rodando em http://localhost:${PORT}`);
});
