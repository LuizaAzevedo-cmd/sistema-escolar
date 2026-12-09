const api = {
  login: '/api/login',
  users: '/api/users',
  alunos: '/api/alunos',
  professores: '/api/professores',
  disciplinas: '/api/disciplinas',
  matriculas: '/api/matriculas'
};

let currentUser = null;
let adminToken = null;

/* ===== ELEMENTOS ===== */
const loginScreen = document.getElementById('login-screen');
const dashboard = document.getElementById('dashboard');
const screenContent = document.getElementById('screen-content');
const navRight = document.getElementById('nav-right');

const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');

document.getElementById('btn-login').onclick = login;
document.getElementById('btn-logout').onclick = () => location.reload();
document.getElementById('btn-users').onclick = showUsers;
document.getElementById('btn-alunos').onclick = showAlunos;
document.getElementById('btn-professores').onclick = showProfessores;
document.getElementById('btn-disciplinas').onclick = showDisciplinas;
document.getElementById('btn-matriculas').onclick = showMatriculas;

/* ===== LOGIN ===== */
async function login() {
  const username = usernameInput.value;
  const password = passwordInput.value;

  const res = await fetch(api.login, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });

  if (!res.ok) {
    document.getElementById('login-msg').innerText = 'Login inválido';
    return;
  }

  const data = await res.json();
  currentUser = data;
  adminToken = data.is_admin ? data.token : null;

  loginScreen.style.display = 'none';
  dashboard.style.display = 'block';

  navRight.innerHTML =
    `<span class="text-white me-3">Olá, ${data.username}${data.is_admin ? ' (admin)' : ''}</span>`;

  showDashboard();
}

function showDashboard() {
  screenContent.innerHTML =
    `<div class="card p-4">Bem-vindo ao Sistema Escolar.</div>`;
}

/* ===== USERS ===== */
async function showUsers() {
  const users = await fetch(api.users).then(r => r.json());

  let html = `
  <div class="card p-3">
    <h5>Usuários</h5>
    <table class="table table-sm">
      <thead><tr><th>ID</th><th>Usuário</th><th>Nome</th><th>Admin</th></tr></thead><tbody>`;

  users.forEach(u => {
    html += `
      <tr>
        <td>${u.id}</td>
        <td>${u.username}</td>
        <td>${u.full_name || ''}</td>
        <td>${u.is_admin ? 'Sim' : 'Não'}</td>
      </tr>`;
  });

  html += `</tbody></table></div>`;
  screenContent.innerHTML = html;
}

/* ===== ALUNOS ===== */
async function showAlunos() {
  const alunos = await fetch(api.alunos).then(r => r.json());

  let html = `
  <div class="card p-3">
    <h5>Alunos</h5>
    <button class="btn btn-success btn-sm mb-2" onclick="showAlunoForm()">Novo aluno</button>
    <table class="table table-sm">
      <thead><tr><th>Matrícula</th><th>Nome</th><th>Email</th><th>Ações</th></tr></thead><tbody>`;

  alunos.forEach(a => {
    html += `
      <tr>
        <td>${a.matricula}</td>
        <td>${a.nome}</td>
        <td>${a.email || ''}</td>
        <td>
          <button class="btn btn-sm btn-primary" onclick="showAlunoForm(${a.matricula})">Editar</button>
          <button class="btn btn-sm btn-danger" onclick="deleteAluno(${a.matricula})">Excluir</button>
        </td>
      </tr>`;
  });

  html += `</tbody></table></div>`;
  screenContent.innerHTML = html;
}

function showAlunoForm(matricula = null) {
  const edit = matricula !== null;

  screenContent.innerHTML = `
  <div class="card p-3">
    <h5>${edit ? 'Editar' : 'Novo'} aluno</h5>
    ${edit ? `<input class="form-control mb-2" disabled value="${matricula}">` : ''}
    <input id="aNome" class="form-control mb-2" placeholder="Nome">
    <input id="aEmail" class="form-control mb-2" placeholder="Email">
    <button class="btn btn-primary" onclick="saveAluno(${edit ? matricula : 'null'})">Salvar</button>
    <button class="btn btn-secondary" onclick="showAlunos()">Cancelar</button>
  </div>`;

  if (edit) {
    fetch(api.alunos).then(r => r.json()).then(list => {
      const a = list.find(x => x.matricula == matricula);
      document.getElementById('aNome').value = a.nome;
      document.getElementById('aEmail').value = a.email || '';
    });
  }
}

async function saveAluno(matricula) {
  const payload = {
    nome: document.getElementById('aNome').value,
    email: document.getElementById('aEmail').value
  };

  await fetch(matricula ? `${api.alunos}/${matricula}` : api.alunos, {
    method: matricula ? 'PUT' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': adminToken
    },
    body: JSON.stringify(payload)
  });

  showAlunos();
}

async function deleteAluno(m) {
  if (!confirm('Excluir aluno?')) return;

  await fetch(`${api.alunos}/${m}`, {
    method: 'DELETE',
    headers: { 'x-auth-token': adminToken }
  });

  showAlunos();
}

/* ===== DISCIPLINAS ===== */
async function showDisciplinas() {
  const list = await fetch(api.disciplinas).then(r => r.json());

  let html = `
  <div class="card p-3">
    <h5>Disciplinas</h5>
    <button class="btn btn-success btn-sm mb-2" onclick="showDiscForm()">Nova disciplina</button>
    <table class="table table-sm">
      <thead><tr><th>Código</th><th>Nome</th><th>Carga</th></tr></thead><tbody>`;

  list.forEach(d => {
    html += `<tr><td>${d.Cod_disciplina}</td><td>${d.nome}</td><td>${d.carga_horaria}</td></tr>`;
  });

  html += `</tbody></table></div>`;
  screenContent.innerHTML = html;
}

function showDiscForm() {
  screenContent.innerHTML = `
  <div class="card p-3">
    <h5>Nova disciplina</h5>
    <input id="dCod" class="form-control mb-2" placeholder="Código">
    <input id="dNome" class="form-control mb-2" placeholder="Nome">
    <input id="dCarga" class="form-control mb-2" placeholder="Carga horária">
    <button class="btn btn-primary" onclick="saveDisc()">Salvar</button>
    <button class="btn btn-secondary" onclick="showDisciplinas()">Cancelar</button>
  </div>`;
}

async function saveDisc() {
  await fetch(api.disciplinas, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': adminToken
    },
    body: JSON.stringify({
      Cod_disciplina: +document.getElementById('dCod').value,
      nome: document.getElementById('dNome').value,
      carga_horaria: +document.getElementById('dCarga').value
    })
  });

  showDisciplinas();
}

/* ===== PROFESSORES ===== */
async function showProfessores() {
  const list = await fetch(api.professores).then(r => r.json());

  let html = `
  <div class="card p-3">
    <h5>Professores</h5>
    <table class="table table-sm">
      <thead><tr><th>ID</th><th>Nome</th><th>Email</th></tr></thead><tbody>`;

  list.forEach(p => {
    html += `<tr><td>${p.Cod_professor}</td><td>${p.nome}</td><td>${p.Email_professor || ''}</td></tr>`;
  });

  html += `</tbody></table></div>`;
  screenContent.innerHTML = html;
}

/* ===== MATRÍCULAS ===== */
async function showMatriculas() {
  const list = await fetch(api.matriculas).then(r => r.json());

  let html = `
  <div class="card p-3">
    <h5>Matrículas</h5>
    <table class="table table-sm">
      <thead><tr><th>Aluno</th><th>Disciplina</th></tr></thead><tbody>`;

  list.forEach(m => {
    html += `<tr><td>${m.aluno_nome}</td><td>${m.disciplina_nome}</td></tr>`;
  });

  html += `</tbody></table></div>`;
  screenContent.innerHTML = html;
}



// ===== PROFESSORES CRUD (ADICIONADO) =====

async function deleteProfessor(id) {
  if (!confirm('Excluir professor?')) return;

  await fetch(`${api.professores}/${id}`, {
    method: 'DELETE',
    headers: { 'x-auth-token': adminToken }
  });

  showProfessores();
}


// ===== PROFESSORES CRUD =====

async function showProfessores() {
  const list = await fetch(api.professores).then(r => r.json());

  let html = `
  <div class="card p-3">
    <h5>Professores</h5>
    <button class="btn btn-success btn-sm mb-2" onclick="showProfessorForm()">Novo professor</button>
    <table class="table table-sm">
      <thead>
        <tr>
          <th>ID</th>
          <th>Nome</th>
          <th>Email</th>
          <th>Disciplina</th>
          <th>Ações</th>
        </tr>
      </thead>
      <tbody>`;

  list.forEach(p => {
    html += `
      <tr>
        <td>${p.Cod_professor}</td>
        <td>${p.nome}</td>
        <td>${p.Email_professor || ''}</td>
        <td>${p.Cod_disciplina_prof || ''}</td>
        <td>
          <button class="btn btn-sm btn-primary" onclick="showProfessorForm(${p.Cod_professor})">Editar</button>
          <button class="btn btn-sm btn-danger" onclick="deleteProfessor(${p.Cod_professor})">Excluir</button>
        </td>
      </tr>`;
  });

  html += `</tbody></table></div>`;
  screenContent.innerHTML = html;
}
function showProfessorForm(id = null) {
  const edit = id !== null;

  screenContent.innerHTML = `
  <div class="card p-3">
    <h5>${edit ? 'Editar' : 'Novo'} professor</h5>

    ${edit ? `<input class="form-control mb-2" disabled value="${id}">`
           : `<input id="pId" class="form-control mb-2" placeholder="ID">`}

    <input id="pNome" class="form-control mb-2" placeholder="Nome">
    <input id="pEmail" class="form-control mb-2" placeholder="Email">
    <input id="pDisc" class="form-control mb-2" placeholder="Código disciplina">

    <button class="btn btn-primary" onclick="saveProfessor(${edit ? id : 'null'})">Salvar</button>
    <button class="btn btn-secondary" onclick="showProfessores()">Cancelar</button>
  </div>`;

  if (edit) {
    fetch(api.professores).then(r => r.json()).then(list => {
      const p = list.find(x => x.Cod_professor == id);

      document.getElementById('pNome').value = p.nome;
      document.getElementById('pEmail').value = p.Email_professor || '';
      document.getElementById('pDisc').value = p.Cod_disciplina_prof || '';
    });
  }
}

async function saveProfessor(id) {
  const payload = {
    Cod_professor: id ?? +document.getElementById('pId').value,
    nome: document.getElementById('pNome').value,
    Email_professor: document.getElementById('pEmail').value,
    Cod_disciplina_prof: +document.getElementById('pDisc').value || null
  };

  await fetch(id ? `${api.professores}/${id}` : api.professores, {
    method: id ? 'PUT' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': adminToken
    },
    body: JSON.stringify(payload)
  });

  showProfessores();
}

async function deleteProfessor(id) {
  if (!confirm('Excluir professor?')) return;

  await fetch(`${api.professores}/${id}`, {
    method: 'DELETE',
    headers: { 'x-auth-token': adminToken }
  });

  showProfessores();
}
