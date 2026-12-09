
const express = require('express');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const DB_DIR = path.join(__dirname, 'db');
const DB_FILE = path.join(DB_DIR, 'sistema.db');
const INIT_SQL = path.join(DB_DIR, 'init.sql');

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Cria o banco apenas quando ele ainda não existe. O banco existente é preservado.
if (!fs.existsSync(DB_FILE)) {
  const initSql = fs.readFileSync(INIT_SQL, 'utf8');
  const initialDb = new sqlite3.Database(DB_FILE);
  initialDb.exec(initSql, (err) => {
    if (err) console.error('Erro ao inicializar o banco:', err.message);
    else console.log('Banco de dados criado com sucesso.');
    initialDb.close();
  });
}

const db = new sqlite3.Database(DB_FILE, (err) => {
  if (err) console.error('Erro ao abrir o banco:', err.message);
  else {
    db.run('PRAGMA foreign_keys = ON');
    console.log('Banco SQLite conectado.');
  }
});

function sendDbError(res, err) {
  console.error(err);
  if (err && /UNIQUE constraint failed/i.test(err.message)) {
    return res.status(409).json({ error: 'Já existe um registro com esse código ou usuário.' });
  }
  if (err && /FOREIGN KEY constraint failed/i.test(err.message)) {
    return res.status(409).json({ error: 'Não é possível concluir: existem registros relacionados a este item.' });
  }
  return res.status(500).json({ error: err ? err.message : 'Erro interno no banco de dados.' });
}

function requireAdmin(req, res, next) {
  const token = req.headers['x-auth-token'];
  if (!token) return res.status(401).json({ error: 'Faça login como administrador para continuar.' });

  let decoded;
  try {
    decoded = Buffer.from(token, 'base64').toString('utf8');
  } catch (_) {
    return res.status(401).json({ error: 'Token inválido.' });
  }

  const separator = decoded.indexOf(':');
  if (separator < 1) return res.status(401).json({ error: 'Token inválido.' });
  const id = decoded.slice(0, separator);
  const username = decoded.slice(separator + 1);

  db.get(
    'SELECT id, username, is_admin FROM users WHERE id = ? AND username = ?',
    [id, username],
    (err, user) => {
      if (err) return sendDbError(res, err);
      if (!user || Number(user.is_admin) !== 1) {
        return res.status(403).json({ error: 'Apenas administradores podem realizar esta operação.' });
      }
      req.user = user;
      next();
    }
  );
}

function requireFields(body, fields, res) {
  const missing = fields.filter((field) => body[field] === undefined || body[field] === null || String(body[field]).trim() === '');
  if (missing.length) {
    res.status(400).json({ error: `Preencha os campos obrigatórios: ${missing.join(', ')}.` });
    return false;
  }
  return true;
}

// LOGIN
app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Informe usuário e senha.' });

  db.get(
    'SELECT id, username, full_name, is_admin FROM users WHERE username = ? AND password = ?',
    [String(username).trim(), String(password)],
    (err, row) => {
      if (err) return sendDbError(res, err);
      if (!row) return res.status(401).json({ error: 'Credenciais inválidas.' });
      const token = Buffer.from(`${row.id}:${row.username}`).toString('base64');
      return res.json({ ...row, is_admin: Number(row.is_admin) === 1, token });
    }
  );
});

// USUÁRIOS: CRUD exclusivo do administrador
app.get('/api/users', requireAdmin, (req, res) => {
  db.all('SELECT id, username, full_name, is_admin FROM users ORDER BY id', (err, rows) => {
    if (err) return sendDbError(res, err);
    res.json(rows);
  });
});

app.post('/api/users', requireAdmin, (req, res) => {
  const { username, password, full_name, is_admin } = req.body || {};
  if (!requireFields(req.body || {}, ['username', 'password', 'full_name'], res)) return;
  db.run(
    'INSERT INTO users (username, password, full_name, is_admin) VALUES (?, ?, ?, ?)',
    [String(username).trim(), String(password), String(full_name).trim(), Number(is_admin) === 1 ? 1 : 0],
    function (err) {
      if (err) return sendDbError(res, err);
      res.status(201).json({ id: this.lastID, message: 'Usuário cadastrado com sucesso.' });
    }
  );
});

app.put('/api/users/:id', requireAdmin, (req, res) => {
  const { username, password, full_name, is_admin } = req.body || {};
  if (!requireFields(req.body || {}, ['username', 'full_name'], res)) return;
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'ID de usuário inválido.' });
  if (id === req.user.id && Number(is_admin) !== 1) {
    return res.status(400).json({ error: 'Você não pode retirar seu próprio perfil de administrador.' });
  }

  const sql = password
    ? 'UPDATE users SET username = ?, password = ?, full_name = ?, is_admin = ? WHERE id = ?'
    : 'UPDATE users SET username = ?, full_name = ?, is_admin = ? WHERE id = ?';
  const params = password
    ? [String(username).trim(), String(password), String(full_name).trim(), Number(is_admin) === 1 ? 1 : 0, id]
    : [String(username).trim(), String(full_name).trim(), Number(is_admin) === 1 ? 1 : 0, id];

  db.run(sql, params, function (err) {
    if (err) return sendDbError(res, err);
    if (!this.changes) return res.status(404).json({ error: 'Usuário não encontrado.' });
    res.json({ changes: this.changes, message: 'Usuário atualizado com sucesso.' });
  });
});

app.delete('/api/users/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'ID de usuário inválido.' });
  if (id === req.user.id) return res.status(400).json({ error: 'Você não pode excluir o usuário que está utilizando.' });

  db.get('SELECT COUNT(*) AS total FROM users WHERE is_admin = 1', (countErr, row) => {
    if (countErr) return sendDbError(res, countErr);
    db.get('SELECT is_admin FROM users WHERE id = ?', [id], (findErr, target) => {
      if (findErr) return sendDbError(res, findErr);
      if (!target) return res.status(404).json({ error: 'Usuário não encontrado.' });
      if (Number(target.is_admin) === 1 && row.total <= 1) {
        return res.status(400).json({ error: 'O sistema precisa manter pelo menos um administrador.' });
      }
      db.run('DELETE FROM users WHERE id = ?', [id], function (err) {
        if (err) return sendDbError(res, err);
        res.json({ changes: this.changes, message: 'Usuário excluído com sucesso.' });
      });
    });
  });
});

// ALUNOS: CRUD
app.get('/api/alunos', (req, res) => {
  db.all('SELECT matricula, nome, email FROM Aluno ORDER BY matricula', (err, rows) => {
    if (err) return sendDbError(res, err);
    res.json(rows);
  });
});

app.post('/api/alunos', requireAdmin, (req, res) => {
  const { nome, email } = req.body || {};
  if (!requireFields(req.body || {}, ['nome'], res)) return;
  db.get('SELECT COALESCE(MAX(matricula), 2026009999) + 1 AS nova FROM Aluno', (err, row) => {
    if (err) return sendDbError(res, err);
    db.run(
      'INSERT INTO Aluno (matricula, nome, email) VALUES (?, ?, ?)',
      [row.nova, String(nome).trim(), email ? String(email).trim() : null],
      function (insertErr) {
        if (insertErr) return sendDbError(res, insertErr);
        res.status(201).json({ matricula: row.nova, message: 'Aluno cadastrado com sucesso.' });
      }
    );
  });
});

app.put('/api/alunos/:matricula', requireAdmin, (req, res) => {
  const { nome, email } = req.body || {};
  if (!requireFields(req.body || {}, ['nome'], res)) return;
  db.run(
    'UPDATE Aluno SET nome = ?, email = ? WHERE matricula = ?',
    [String(nome).trim(), email ? String(email).trim() : null, req.params.matricula],
    function (err) {
      if (err) return sendDbError(res, err);
      if (!this.changes) return res.status(404).json({ error: 'Aluno não encontrado.' });
      res.json({ changes: this.changes, message: 'Aluno atualizado com sucesso.' });
    }
  );
});

app.delete('/api/alunos/:matricula', requireAdmin, (req, res) => {
  db.run('DELETE FROM Aluno WHERE matricula = ?', [req.params.matricula], function (err) {
    if (err) return sendDbError(res, err);
    if (!this.changes) return res.status(404).json({ error: 'Aluno não encontrado.' });
    res.json({ changes: this.changes, message: 'Aluno excluído com sucesso.' });
  });
});

// DISCIPLINAS: CRUD
app.get('/api/disciplinas', (req, res) => {
  db.all('SELECT Cod_disciplina, nome, carga_horaria FROM Disciplina ORDER BY Cod_disciplina', (err, rows) => {
    if (err) return sendDbError(res, err);
    res.json(rows);
  });
});

app.post('/api/disciplinas', requireAdmin, (req, res) => {
  const { Cod_disciplina, nome, carga_horaria } = req.body || {};
  if (!requireFields(req.body || {}, ['Cod_disciplina', 'nome'], res)) return;
  const codigo = Number(Cod_disciplina);
  const carga = carga_horaria === '' || carga_horaria == null ? null : Number(carga_horaria);
  if (!Number.isInteger(codigo) || codigo <= 0) return res.status(400).json({ error: 'Informe um código numérico válido.' });
  if (carga !== null && (!Number.isInteger(carga) || carga <= 0)) return res.status(400).json({ error: 'A carga horária deve ser um número inteiro positivo.' });
  db.run(
    'INSERT INTO Disciplina (Cod_disciplina, nome, carga_horaria) VALUES (?, ?, ?)',
    [codigo, String(nome).trim(), carga],
    function (err) {
      if (err) return sendDbError(res, err);
      res.status(201).json({ id: codigo, message: 'Disciplina cadastrada com sucesso.' });
    }
  );
});

app.put('/api/disciplinas/:id', requireAdmin, (req, res) => {
  const { nome, carga_horaria } = req.body || {};
  if (!requireFields(req.body || {}, ['nome'], res)) return;
  const carga = carga_horaria === '' || carga_horaria == null ? null : Number(carga_horaria);
  if (carga !== null && (!Number.isInteger(carga) || carga <= 0)) return res.status(400).json({ error: 'A carga horária deve ser um número inteiro positivo.' });
  db.run(
    'UPDATE Disciplina SET nome = ?, carga_horaria = ? WHERE Cod_disciplina = ?',
    [String(nome).trim(), carga, req.params.id],
    function (err) {
      if (err) return sendDbError(res, err);
      if (!this.changes) return res.status(404).json({ error: 'Disciplina não encontrada.' });
      res.json({ changes: this.changes, message: 'Disciplina atualizada com sucesso.' });
    }
  );
});

app.delete('/api/disciplinas/:id', requireAdmin, (req, res) => {
  db.run('DELETE FROM Disciplina WHERE Cod_disciplina = ?', [req.params.id], function (err) {
    if (err) return sendDbError(res, err);
    if (!this.changes) return res.status(404).json({ error: 'Disciplina não encontrada.' });
    res.json({ changes: this.changes, message: 'Disciplina excluída com sucesso.' });
  });
});

// PROFESSORES: CRUD
app.get('/api/professores', (req, res) => {
  db.all(
    `SELECT p.Cod_professor, p.nome, p.Email_professor, p.Cod_disciplina_prof,
            d.nome AS disciplina_nome
     FROM Professor p
     LEFT JOIN Disciplina d ON d.Cod_disciplina = p.Cod_disciplina_prof
     ORDER BY p.Cod_professor`,
    (err, rows) => {
      if (err) return sendDbError(res, err);
      res.json(rows);
    }
  );
});

app.post('/api/professores', requireAdmin, (req, res) => {
  const { Cod_professor, nome, Email_professor, Cod_disciplina_prof } = req.body || {};
  if (!requireFields(req.body || {}, ['Cod_professor', 'nome'], res)) return;
  const codigo = Number(Cod_professor);
  if (!Number.isInteger(codigo) || codigo <= 0) return res.status(400).json({ error: 'Informe um código numérico válido para o professor.' });
  db.run(
    'INSERT INTO Professor (Cod_professor, nome, Email_professor, Cod_disciplina_prof) VALUES (?, ?, ?, ?)',
    [codigo, String(nome).trim(), Email_professor ? String(Email_professor).trim() : null, Cod_disciplina_prof ? Number(Cod_disciplina_prof) : null],
    function (err) {
      if (err) return sendDbError(res, err);
      res.status(201).json({ id: codigo, message: 'Professor cadastrado com sucesso.' });
    }
  );
});

app.put('/api/professores/:id', requireAdmin, (req, res) => {
  const { nome, Email_professor, Cod_disciplina_prof } = req.body || {};
  if (!requireFields(req.body || {}, ['nome'], res)) return;
  db.run(
    'UPDATE Professor SET nome = ?, Email_professor = ?, Cod_disciplina_prof = ? WHERE Cod_professor = ?',
    [String(nome).trim(), Email_professor ? String(Email_professor).trim() : null, Cod_disciplina_prof ? Number(Cod_disciplina_prof) : null, req.params.id],
    function (err) {
      if (err) return sendDbError(res, err);
      if (!this.changes) return res.status(404).json({ error: 'Professor não encontrado.' });
      res.json({ changes: this.changes, message: 'Professor atualizado com sucesso.' });
    }
  );
});

app.delete('/api/professores/:id', requireAdmin, (req, res) => {
  db.run('DELETE FROM Professor WHERE Cod_professor = ?', [req.params.id], function (err) {
    if (err) return sendDbError(res, err);
    if (!this.changes) return res.status(404).json({ error: 'Professor não encontrado.' });
    res.json({ changes: this.changes, message: 'Professor excluído com sucesso.' });
  });
});

// MATRÍCULAS (relação N-N): CRUD
app.get('/api/matriculas', (req, res) => {
  db.all(
    `SELECT c.matricula_aluno, a.nome AS aluno_nome,
            c.Cod_disciplina_aluno, d.nome AS disciplina_nome
     FROM Cursa c
     JOIN Aluno a ON a.matricula = c.matricula_aluno
     JOIN Disciplina d ON d.Cod_disciplina = c.Cod_disciplina_aluno
     ORDER BY a.nome, d.nome`,
    (err, rows) => {
      if (err) return sendDbError(res, err);
      res.json(rows);
    }
  );
});

app.post('/api/matriculas', requireAdmin, (req, res) => {
  const { matricula_aluno, Cod_disciplina_aluno } = req.body || {};
  if (!requireFields(req.body || {}, ['matricula_aluno', 'Cod_disciplina_aluno'], res)) return;
  db.run(
    'INSERT INTO Cursa (matricula_aluno, Cod_disciplina_aluno) VALUES (?, ?)',
    [Number(matricula_aluno), Number(Cod_disciplina_aluno)],
    function (err) {
      if (err) return sendDbError(res, err);
      res.status(201).json({ message: 'Matrícula realizada com sucesso.' });
    }
  );
});

app.put('/api/matriculas/:matricula/:disciplina', requireAdmin, (req, res) => {
  const { matricula_aluno, Cod_disciplina_aluno } = req.body || {};
  if (!requireFields(req.body || {}, ['matricula_aluno', 'Cod_disciplina_aluno'], res)) return;
  db.run(
    `UPDATE Cursa SET matricula_aluno = ?, Cod_disciplina_aluno = ?
     WHERE matricula_aluno = ? AND Cod_disciplina_aluno = ?`,
    [Number(matricula_aluno), Number(Cod_disciplina_aluno), req.params.matricula, req.params.disciplina],
    function (err) {
      if (err) return sendDbError(res, err);
      if (!this.changes) return res.status(404).json({ error: 'Matrícula não encontrada.' });
      res.json({ changes: this.changes, message: 'Matrícula atualizada com sucesso.' });
    }
  );
});

app.delete('/api/matriculas/:matricula/:disciplina', requireAdmin, (req, res) => {
  db.run(
    'DELETE FROM Cursa WHERE matricula_aluno = ? AND Cod_disciplina_aluno = ?',
    [req.params.matricula, req.params.disciplina],
    function (err) {
      if (err) return sendDbError(res, err);
      if (!this.changes) return res.status(404).json({ error: 'Matrícula não encontrada.' });
      res.json({ changes: this.changes, message: 'Matrícula cancelada com sucesso.' });
    }
  );
});

// CONSULTAS SQL COM JOIN (três consultas distintas para relatórios)
app.get('/api/consultas/alunos-disciplinas', (req, res) => {
  db.all(
    `SELECT a.matricula, a.nome AS aluno, d.Cod_disciplina, d.nome AS disciplina
     FROM Aluno a
     JOIN Cursa c ON c.matricula_aluno = a.matricula
     JOIN Disciplina d ON d.Cod_disciplina = c.Cod_disciplina_aluno
     ORDER BY a.nome, d.nome`,
    (err, rows) => err ? sendDbError(res, err) : res.json(rows)
  );
});

app.get('/api/consultas/professores-disciplinas', (req, res) => {
  db.all(
    `SELECT p.Cod_professor, p.nome AS professor, d.Cod_disciplina, d.nome AS disciplina
     FROM Professor p
     JOIN Disciplina d ON d.Cod_disciplina = p.Cod_disciplina_prof
     ORDER BY p.nome`,
    (err, rows) => err ? sendDbError(res, err) : res.json(rows)
  );
});

app.get('/api/consultas/matriculas-detalhadas', (req, res) => {
  db.all(
    `SELECT a.nome AS aluno, a.email, d.nome AS disciplina,
            d.carga_horaria, p.nome AS professor
     FROM Cursa c
     JOIN Aluno a ON a.matricula = c.matricula_aluno
     JOIN Disciplina d ON d.Cod_disciplina = c.Cod_disciplina_aluno
     LEFT JOIN Professor p ON p.Cod_disciplina_prof = d.Cod_disciplina
     ORDER BY a.nome, d.nome`,
    (err, rows) => err ? sendDbError(res, err) : res.json(rows)
  );
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => console.log(`Sistema Escolar rodando em http://localhost:${PORT}`));
