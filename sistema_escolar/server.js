const express = require('express');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const DB_DIR = path.join(__dirname, 'db');
const DB_FILE = path.join(DB_DIR, 'sistema.db');
const INIT_SQL = path.join(DB_DIR, 'init.sql');

if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR);

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

//  INIT DB 
if (!fs.existsSync(DB_FILE)) {
  console.log('Criando DB de init.sql...');
  const initSql = fs.readFileSync(INIT_SQL, 'utf8');
  const tmpdb = new sqlite3.Database(DB_FILE);
  tmpdb.exec(initSql, err => {
    if (err) console.error(err);
    else console.log('DB iniciado.');
    tmpdb.close();
  });
}

const db = new sqlite3.Database(DB_FILE);

//  LOGIN
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  db.get(
    'SELECT id, username, full_name, is_admin FROM users WHERE username=? AND password=?',
    [username, password],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!row) return res.status(401).json({ error: 'Credenciais inválidas' });
      const token = Buffer.from(`${row.id}:${row.username}`).toString('base64');
      res.json({ ...row, is_admin: !!row.is_admin, token });
    }
  );
});

function requireAdmin(req, res, next) {
  const token = req.headers['x-auth-token'];
  if (!token) return res.status(401).json({ error: 'Token requerido' });
  const [id, username] = Buffer.from(token, 'base64').toString().split(':');
  db.get(
    'SELECT is_admin FROM users WHERE id=? AND username=?',
    [id, username],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!row || !row.is_admin) return res.status(403).json({ error: 'Admin apenas' });
      next();
    }
  );
}

//  USERS 
app.get('/api/users', (req, res) => {
  db.all('SELECT id, username, full_name, is_admin FROM users', (e, r) =>
    e ? res.status(500).json({ error: e.message }) : res.json(r)
  );
});

//  ALUNOS (MATRÍCULA AUTOMÁTICA) 
app.get('/api/alunos', (req, res) => {
  db.all('SELECT * FROM Aluno', (e, r) =>
    e ? res.status(500).json({ error: e.message }) : res.json(r)
  );
});

app.post('/api/alunos', requireAdmin, (req, res) => {
  const { nome, email } = req.body;

  db.get('SELECT MAX(matricula) AS ultima FROM Aluno', (err, row) => {
    if (err) return res.status(500).json({ error: err.message });

    const base = 2026010000;
    const novaMatricula = row && row.ultima ? row.ultima + 1 : base;

    db.run(
      'INSERT INTO Aluno (matricula, nome, email) VALUES (?, ?, ?)',
      [novaMatricula, nome, email],
      err => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ matricula: novaMatricula });
      }
    );
  });
});

app.put('/api/alunos/:matricula', requireAdmin, (req, res) => {
  const { nome, email } = req.body;
  db.run(
    'UPDATE Aluno SET nome=?, email=? WHERE matricula=?',
    [nome, email, req.params.matricula],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ changes: this.changes });
    }
  );
});

app.delete('/api/alunos/:matricula', requireAdmin, (req, res) => {
  db.run(
    'DELETE FROM Aluno WHERE matricula=?',
    [req.params.matricula],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ changes: this.changes });
    }
  );
});

// OUTROS CRUDs (iguais)
app.get('/api/disciplinas', (req, res) => {
  db.all('SELECT * FROM Disciplina', (e, r) =>
    e ? res.status(500).json({ error: e.message }) : res.json(r)
  );
});

app.get('/api/professores', (req, res) => {
  db.all('SELECT * FROM Professor', (e, r) =>
    e ? res.status(500).json({ error: e.message }) : res.json(r)
  );
});

app.get('/api/matriculas', (req, res) => {
  db.all(
    `SELECT c.matricula_aluno, a.nome aluno_nome, d.nome disciplina_nome, c.Cod_disciplina_aluno
     FROM Cursa c
     JOIN Aluno a ON a.matricula=c.matricula_aluno
     JOIN Disciplina d ON d.Cod_disciplina=c.Cod_disciplina_aluno`,
    (e, r) => (e ? res.status(500).json({ error: e.message }) : res.json(r))
  );
});



// ===== PROFESSORES CRUD =====
app.post('/api/professores', requireAdmin, (req, res) => {
  const { Cod_professor, nome, Email_professor, Cod_disciplina_prof } = req.body;

  db.run(
    `INSERT INTO Professor (Cod_professor, nome, Email_professor, Cod_disciplina_prof)
     VALUES (?, ?, ?, ?)`,
    [Cod_professor, nome, Email_professor, Cod_disciplina_prof],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: Cod_professor });
    }
  );
});

app.put('/api/professores/:id', requireAdmin, (req, res) => {
  const { nome, Email_professor, Cod_disciplina_prof } = req.body;

  db.run(
    `UPDATE Professor SET nome=?, Email_professor=?, Cod_disciplina_prof=? 
     WHERE Cod_professor=?`,
    [nome, Email_professor, Cod_disciplina_prof, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ changes: this.changes });
    }
  );
});

app.delete('/api/professores/:id', requireAdmin, (req, res) => {
  db.run(
    `DELETE FROM Professor WHERE Cod_professor=?`,
    [req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ changes: this.changes });
    }
  );
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(3000, () => console.log('Server rodando na 3000'));



