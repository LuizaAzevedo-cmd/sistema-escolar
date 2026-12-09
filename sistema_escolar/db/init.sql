PRAGMA foreign_keys = ON;

-- ===== TABELAS =====

CREATE TABLE IF NOT EXISTS Aluno (
  matricula INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT
);

CREATE TABLE IF NOT EXISTS Disciplina (
  Cod_disciplina INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  carga_horaria INTEGER
);

CREATE TABLE IF NOT EXISTS Professor (
  Cod_professor INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  Email_professor TEXT,
  Cod_disciplina_prof INTEGER,
  FOREIGN KEY (Cod_disciplina_prof) REFERENCES Disciplina (Cod_disciplina)
);

CREATE TABLE IF NOT EXISTS Cursa (
  matricula_aluno INTEGER,
  Cod_disciplina_aluno INTEGER,
  PRIMARY KEY (matricula_aluno, Cod_disciplina_aluno),
  FOREIGN KEY (matricula_aluno) REFERENCES Aluno (matricula) ON DELETE CASCADE,
  FOREIGN KEY (Cod_disciplina_aluno) REFERENCES Disciplina (Cod_disciplina) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  full_name TEXT,
  is_admin INTEGER DEFAULT 0
);

-- ===== DADOS INICIAIS =====

-- Alunos 
INSERT OR IGNORE INTO Aluno (matricula, nome, email) VALUES
  (2026010000, 'Ana Silva', 'ana.silva@gmail.com'),
  (2026010001, 'Bruno Souza', 'bruno.souza@gmail.com'),
  (2026010002, 'Carlos Lima', 'carlos.lima@gmail.com');

-- Disciplinas
INSERT OR IGNORE INTO Disciplina (Cod_disciplina, nome, carga_horaria) VALUES
  (10, 'Matemática', 80),
  (20, 'Português', 60),
  (30, 'Informática', 100);

-- Professores
INSERT OR IGNORE INTO Professor (Cod_professor, nome, Email_professor, Cod_disciplina_prof) VALUES
  (1, 'Daniel Martins', 'daniel.m@gmail.com', 30),
  (2, 'Marçal Souza', 'marcal@gmail.com', 20);

-- Matrículas (
INSERT OR IGNORE INTO Cursa (matricula_aluno, Cod_disciplina_aluno) VALUES
  (2026010000, 10),
  (2026010000, 30),
  (2026010001, 20);

-- Usuários do sistema
INSERT OR IGNORE INTO users (id, username, password, full_name, is_admin) VALUES
  (1, 'admin', 'admin123', 'Administrador', 1),
  (2, 'valeska', 'senha123', 'Valeska Lima', 0),
  (3, 'lorranny', 'senha321', 'Lorranny Lima', 2);
