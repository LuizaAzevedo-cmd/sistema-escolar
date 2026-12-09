const api = {
  login: '/api/login',
  users: '/api/users',
  alunos: '/api/alunos',
  professores: '/api/professores',
  disciplinas: '/api/disciplinas',
  matriculas: '/api/matriculas',
  consultas: '/api/consultas'
};

let currentUser = null;
let adminToken = null;

const loginScreen = document.getElementById('login-screen');
const dashboard = document.getElementById('dashboard');
const screenContent = document.getElementById('screen-content');
const navRight = document.getElementById('nav-right');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');

const btnLogin = document.getElementById('btn-login');
if (btnLogin) btnLogin.onclick = login;
document.getElementById('btn-logout').onclick = () => location.reload();
document.getElementById('btn-users').onclick = showUsers;
document.getElementById('btn-alunos').onclick = showAlunos;
document.getElementById('btn-professores').onclick = showProfessores;
document.getElementById('btn-disciplinas').onclick = showDisciplinas;
document.getElementById('btn-matriculas').onclick = showMatriculas;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function authHeaders(json = true) {
  const headers = {};
  if (json) headers['Content-Type'] = 'application/json';
  if (adminToken) headers['x-auth-token'] = adminToken;
  return headers;
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);
  let data = {};
  try { data = await response.json(); } catch (_) {}
  if (!response.ok) throw new Error(data.error || `Erro na solicitação (${response.status}).`);
  return data;
}

function showMessage(message, type = 'success') {
  const old = document.getElementById('app-message');
  if (old) old.remove();
  const div = document.createElement('div');
  div.id = 'app-message';
  div.className = `alert alert-${type} mt-3`;
  div.textContent = message;
  screenContent.prepend(div);
}

function showError(error) {
  alert(error.message || 'Ocorreu um erro inesperado.');
}

async function login() {
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  const message = document.getElementById('login-msg');
  message.textContent = '';

  try {
    const data = await apiRequest(api.login, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    currentUser = data;
    adminToken = data.is_admin ? data.token : null;
    loginScreen.style.display = 'none';
    dashboard.style.display = 'block';
    document.getElementById('btn-users').style.display = data.is_admin ? '' : 'none';
    navRight.innerHTML = `<span class="text-white me-3">Olá, ${escapeHtml(data.username)}${data.is_admin ? ' (admin)' : ''}</span>`;
    showDashboard();
  } catch (error) {
    message.textContent = error.message === 'Credenciais inválidas.' ? 'Login inválido' : error.message;
  }
}

function showDashboard() {
  screenContent.innerHTML = '<div class="card p-4">Bem-vindo ao Sistema Escolar. Selecione uma opção acima para começar.</div>';
}

// USUÁRIOS — somente administrador
async function showUsers() {
  if (!adminToken) return alert('Apenas o administrador pode gerenciar usuários.');
  try {
    const users = await apiRequest(api.users, { headers: authHeaders(false) });
    let html = `<div class="card p-3"><div class="d-flex justify-content-between align-items-center mb-3"><h5>Gerenciamento de usuários</h5><button class="btn btn-success btn-sm" onclick="showUserForm()">Novo usuário</button></div>
      <div class="table-responsive"><table class="table table-sm table-striped"><thead><tr><th>ID</th><th>Usuário</th><th>Nome</th><th>Perfil</th><th>Ações</th></tr></thead><tbody>`;
    users.forEach(u => {
      html += `<tr><td>${u.id}</td><td>${escapeHtml(u.username)}</td><td>${escapeHtml(u.full_name)}</td><td>${Number(u.is_admin) === 1 ? 'Administrador' : 'Usuário'}</td><td><button class="btn btn-primary btn-sm me-1" onclick="showUserForm(${u.id})">Editar</button><button class="btn btn-danger btn-sm" onclick="deleteUser(${u.id})">Excluir</button></td></tr>`;
    });
    html += '</tbody></table></div></div>';
    screenContent.innerHTML = html;
  } catch (error) { showError(error); }
}

async function showUserForm(id = null) {
  if (!adminToken) return alert('Apenas o administrador pode gerenciar usuários.');
  let user = null;
  if (id !== null) {
    try { user = (await apiRequest(api.users, { headers: authHeaders(false) })).find(u => u.id === id); }
    catch (error) { return showError(error); }
    if (!user) return alert('Usuário não encontrado.');
  }
  screenContent.innerHTML = `<div class="card p-3"><h5>${user ? 'Editar' : 'Novo'} usuário</h5>
    <label class="form-label">Nome completo</label><input id="uFullName" class="form-control mb-2" value="${escapeHtml(user?.full_name || '')}" placeholder="Nome completo">
    <label class="form-label">Nome de usuário</label><input id="uUsername" class="form-control mb-2" value="${escapeHtml(user?.username || '')}" placeholder="Usuário">
    <label class="form-label">${user ? 'Nova senha (deixe em branco para manter)' : 'Senha'}</label><input id="uPassword" type="password" class="form-control mb-2" placeholder="Senha">
    <label class="form-label">Perfil</label><select id="uAdmin" class="form-select mb-3"><option value="0" ${user && Number(user.is_admin) !== 1 ? 'selected' : ''}>Usuário comum</option><option value="1" ${!user || Number(user.is_admin) === 1 ? 'selected' : ''}>Administrador</option></select>
    <div><button class="btn btn-primary" onclick="saveUser(${id === null ? 'null' : id})">Salvar</button> <button class="btn btn-secondary" onclick="showUsers()">Cancelar</button></div></div>`;
}

async function saveUser(id) {
  const payload = {
    full_name: document.getElementById('uFullName').value.trim(),
    username: document.getElementById('uUsername').value.trim(),
    password: document.getElementById('uPassword').value,
    is_admin: Number(document.getElementById('uAdmin').value)
  };
  if (!payload.full_name || !payload.username || (id === null && !payload.password)) return alert('Preencha nome, usuário e senha.');
  try {
    await apiRequest(id === null ? api.users : `${api.users}/${id}`, {
      method: id === null ? 'POST' : 'PUT', headers: authHeaders(), body: JSON.stringify(payload)
    });
    await showUsers(); showMessage('Usuário salvo com sucesso.');
  } catch (error) { showError(error); }
}

async function deleteUser(id) {
  if (!confirm('Tem certeza de que deseja excluir este usuário?')) return;
  try {
    await apiRequest(`${api.users}/${id}`, { method: 'DELETE', headers: authHeaders(false) });
    await showUsers(); showMessage('Usuário excluído com sucesso.');
  } catch (error) { showError(error); }
}

// ALUNOS
async function showAlunos() {
  try {
    const alunos = await apiRequest(api.alunos);
    let html = `<div class="card p-3"><div class="d-flex justify-content-between align-items-center mb-3"><h5>Alunos</h5>${adminToken ? '<button class="btn btn-success btn-sm" onclick="showAlunoForm()">Novo aluno</button>' : ''}</div>
      <div class="table-responsive"><table class="table table-sm table-striped"><thead><tr><th>Matrícula</th><th>Nome</th><th>Email</th>${adminToken ? '<th>Ações</th>' : ''}</tr></thead><tbody>`;
    alunos.forEach(a => {
      html += `<tr><td>${a.matricula}</td><td>${escapeHtml(a.nome)}</td><td>${escapeHtml(a.email)}</td>${adminToken ? `<td><button class="btn btn-primary btn-sm me-1" onclick="showAlunoForm(${a.matricula})">Editar</button><button class="btn btn-danger btn-sm" onclick="deleteAluno(${a.matricula})">Excluir</button></td>` : ''}</tr>`;
    });
    html += '</tbody></table></div></div>';
    screenContent.innerHTML = html;
  } catch (error) { showError(error); }
}

async function showAlunoForm(matricula = null) {
  if (!adminToken) return alert('Apenas o administrador pode alterar alunos.');
  let aluno = null;
  if (matricula !== null) {
    try { aluno = (await apiRequest(api.alunos)).find(a => a.matricula === matricula); }
    catch (error) { return showError(error); }
    if (!aluno) return alert('Aluno não encontrado.');
  }
  screenContent.innerHTML = `<div class="card p-3"><h5>${aluno ? 'Editar' : 'Novo'} aluno</h5>${aluno ? `<div class="mb-2"><label class="form-label">Matrícula</label><input class="form-control" disabled value="${aluno.matricula}"></div>` : '<p class="text-muted">A matrícula será gerada automaticamente.</p>'}
    <label class="form-label">Nome</label><input id="aNome" class="form-control mb-2" value="${escapeHtml(aluno?.nome || '')}" placeholder="Nome do aluno">
    <label class="form-label">Email</label><input id="aEmail" type="email" class="form-control mb-3" value="${escapeHtml(aluno?.email || '')}" placeholder="Email">
    <button class="btn btn-primary" onclick="saveAluno(${matricula === null ? 'null' : matricula})">Salvar</button> <button class="btn btn-secondary" onclick="showAlunos()">Cancelar</button></div>`;
}

async function saveAluno(matricula) {
  const payload = { nome: document.getElementById('aNome').value.trim(), email: document.getElementById('aEmail').value.trim() };
  if (!payload.nome) return alert('Informe o nome do aluno.');
  try {
    await apiRequest(matricula === null ? api.alunos : `${api.alunos}/${matricula}`, { method: matricula === null ? 'POST' : 'PUT', headers: authHeaders(), body: JSON.stringify(payload) });
    await showAlunos(); showMessage('Aluno salvo com sucesso.');
  } catch (error) { showError(error); }
}

async function deleteAluno(matricula) {
  if (!confirm('Excluir este aluno? As matrículas dele também serão removidas.')) return;
  try { await apiRequest(`${api.alunos}/${matricula}`, { method: 'DELETE', headers: authHeaders(false) }); await showAlunos(); showMessage('Aluno excluído com sucesso.'); }
  catch (error) { showError(error); }
}

// DISCIPLINAS
async function showDisciplinas() {
  try {
    const list = await apiRequest(api.disciplinas);
    let html = `<div class="card p-3"><div class="d-flex justify-content-between align-items-center mb-3"><h5>Disciplinas</h5>${adminToken ? '<button class="btn btn-success btn-sm" onclick="showDiscForm()">Nova disciplina</button>' : ''}</div>
      <div class="table-responsive"><table class="table table-sm table-striped"><thead><tr><th>Código</th><th>Nome</th><th>Carga horária</th>${adminToken ? '<th>Ações</th>' : ''}</tr></thead><tbody>`;
    list.forEach(d => { html += `<tr><td>${d.Cod_disciplina}</td><td>${escapeHtml(d.nome)}</td><td>${d.carga_horaria ?? ''}</td>${adminToken ? `<td><button class="btn btn-primary btn-sm me-1" onclick="showDiscForm(${d.Cod_disciplina})">Editar</button><button class="btn btn-danger btn-sm" onclick="deleteDisc(${d.Cod_disciplina})">Excluir</button></td>` : ''}</tr>`; });
    html += '</tbody></table></div></div>';
    screenContent.innerHTML = html;
  } catch (error) { showError(error); }
}

async function showDiscForm(id = null) {
  if (!adminToken) return alert('Apenas o administrador pode alterar disciplinas.');
  let disc = null;
  if (id !== null) {
    try { disc = (await apiRequest(api.disciplinas)).find(d => d.Cod_disciplina === id); }
    catch (error) { return showError(error); }
    if (!disc) return alert('Disciplina não encontrada.');
  }
  screenContent.innerHTML = `<div class="card p-3"><h5>${disc ? 'Editar' : 'Nova'} disciplina</h5>
    <label class="form-label">Código</label><input id="dCod" type="number" class="form-control mb-2" ${disc ? 'disabled' : ''} value="${disc?.Cod_disciplina ?? ''}" placeholder="Código da disciplina">
    <label class="form-label">Nome</label><input id="dNome" class="form-control mb-2" value="${escapeHtml(disc?.nome || '')}" placeholder="Nome da disciplina">
    <label class="form-label">Carga horária</label><input id="dCarga" type="number" min="1" class="form-control mb-3" value="${disc?.carga_horaria ?? ''}" placeholder="Carga horária">
    <button class="btn btn-primary" onclick="saveDisc(${id === null ? 'null' : id})">Salvar</button> <button class="btn btn-secondary" onclick="showDisciplinas()">Cancelar</button></div>`;
}

async function saveDisc(id) {
  const payload = { Cod_disciplina: Number(document.getElementById('dCod').value), nome: document.getElementById('dNome').value.trim(), carga_horaria: document.getElementById('dCarga').value ? Number(document.getElementById('dCarga').value) : null };
  if ((!id && (!payload.Cod_disciplina || payload.Cod_disciplina <= 0)) || !payload.nome) return alert('Informe código e nome da disciplina.');
  try {
    await apiRequest(id === null ? api.disciplinas : `${api.disciplinas}/${id}`, { method: id === null ? 'POST' : 'PUT', headers: authHeaders(), body: JSON.stringify(payload) });
    await showDisciplinas(); showMessage('Disciplina salva com sucesso.');
  } catch (error) { showError(error); }
}

async function deleteDisc(id) {
  if (!confirm('Excluir esta disciplina? Matrículas relacionadas serão removidas.')) return;
  try { await apiRequest(`${api.disciplinas}/${id}`, { method: 'DELETE', headers: authHeaders(false) }); await showDisciplinas(); showMessage('Disciplina excluída com sucesso.'); }
  catch (error) { showError(error); }
}

// PROFESSORES
async function showProfessores() {
  try {
    const list = await apiRequest(api.professores);
    let html = `<div class="card p-3"><div class="d-flex justify-content-between align-items-center mb-3"><h5>Professores</h5>${adminToken ? '<button class="btn btn-success btn-sm" onclick="showProfessorForm()">Novo professor</button>' : ''}</div>
      <div class="table-responsive"><table class="table table-sm table-striped"><thead><tr><th>Código</th><th>Nome</th><th>Email</th><th>Disciplina</th>${adminToken ? '<th>Ações</th>' : ''}</tr></thead><tbody>`;
    list.forEach(p => { html += `<tr><td>${p.Cod_professor}</td><td>${escapeHtml(p.nome)}</td><td>${escapeHtml(p.Email_professor)}</td><td>${escapeHtml(p.disciplina_nome || '')}</td>${adminToken ? `<td><button class="btn btn-primary btn-sm me-1" onclick="showProfessorForm(${p.Cod_professor})">Editar</button><button class="btn btn-danger btn-sm" onclick="deleteProfessor(${p.Cod_professor})">Excluir</button></td>` : ''}</tr>`; });
    html += '</tbody></table></div></div>';
    screenContent.innerHTML = html;
  } catch (error) { showError(error); }
}

async function showProfessorForm(id = null) {
  if (!adminToken) return alert('Apenas o administrador pode alterar professores.');
  let professor = null;
  try {
    const [professores, disciplinas] = await Promise.all([apiRequest(api.professores), apiRequest(api.disciplinas)]);
    if (id !== null) professor = professores.find(p => p.Cod_professor === id);
    if (id !== null && !professor) return alert('Professor não encontrado.');
    const options = disciplinas.map(d => `<option value="${d.Cod_disciplina}" ${professor && professor.Cod_disciplina_prof === d.Cod_disciplina ? 'selected' : ''}>${escapeHtml(d.nome)}</option>`).join('');
    screenContent.innerHTML = `<div class="card p-3"><h5>${professor ? 'Editar' : 'Novo'} professor</h5>
      <label class="form-label">Código</label><input id="pId" type="number" class="form-control mb-2" ${professor ? 'disabled' : ''} value="${professor?.Cod_professor ?? ''}" placeholder="Código do professor">
      <label class="form-label">Nome</label><input id="pNome" class="form-control mb-2" value="${escapeHtml(professor?.nome || '')}" placeholder="Nome">
      <label class="form-label">Email</label><input id="pEmail" type="email" class="form-control mb-2" value="${escapeHtml(professor?.Email_professor || '')}" placeholder="Email">
      <label class="form-label">Disciplina</label><select id="pDisc" class="form-select mb-3"><option value="">Sem disciplina</option>${options}</select>
      <button class="btn btn-primary" onclick="saveProfessor(${id === null ? 'null' : id})">Salvar</button> <button class="btn btn-secondary" onclick="showProfessores()">Cancelar</button></div>`;
  } catch (error) { showError(error); }
}

async function saveProfessor(id) {
  const payload = { Cod_professor: Number(document.getElementById('pId').value), nome: document.getElementById('pNome').value.trim(), Email_professor: document.getElementById('pEmail').value.trim(), Cod_disciplina_prof: document.getElementById('pDisc').value ? Number(document.getElementById('pDisc').value) : null };
  if ((!id && (!payload.Cod_professor || payload.Cod_professor <= 0)) || !payload.nome) return alert('Informe código e nome do professor.');
  try {
    await apiRequest(id === null ? api.professores : `${api.professores}/${id}`, { method: id === null ? 'POST' : 'PUT', headers: authHeaders(), body: JSON.stringify(payload) });
    await showProfessores(); showMessage('Professor salvo com sucesso.');
  } catch (error) { showError(error); }
}

async function deleteProfessor(id) {
  if (!confirm('Excluir este professor?')) return;
  try { await apiRequest(`${api.professores}/${id}`, { method: 'DELETE', headers: authHeaders(false) }); await showProfessores(); showMessage('Professor excluído com sucesso.'); }
  catch (error) { showError(error); }
}

// MATRÍCULAS
async function showMatriculas() {
  try {
    const list = await apiRequest(api.matriculas);
    let html = `<div class="card p-3"><div class="d-flex justify-content-between align-items-center mb-3"><h5>Matrículas</h5>${adminToken ? '<button class="btn btn-success btn-sm" onclick="showMatriculaForm()">Nova matrícula</button>' : ''}</div>
      <div class="table-responsive"><table class="table table-sm table-striped"><thead><tr><th>Aluno</th><th>Disciplina</th>${adminToken ? '<th>Ações</th>' : ''}</tr></thead><tbody>`;
    list.forEach(m => { html += `<tr><td>${escapeHtml(m.aluno_nome)}</td><td>${escapeHtml(m.disciplina_nome)}</td>${adminToken ? `<td><button class="btn btn-primary btn-sm me-1" onclick="showMatriculaForm(${m.matricula_aluno}, ${m.Cod_disciplina_aluno})">Editar</button><button class="btn btn-danger btn-sm" onclick="deleteMatricula(${m.matricula_aluno}, ${m.Cod_disciplina_aluno})">Cancelar</button></td>` : ''}</tr>`; });
    html += '</tbody></table></div></div>';
    screenContent.innerHTML = html;
  } catch (error) { showError(error); }
}

async function showMatriculaForm(matriculaAtual = null, disciplinaAtual = null) {
  if (!adminToken) return alert('Apenas o administrador pode realizar matrículas.');
  try {
    const [alunos, disciplinas] = await Promise.all([apiRequest(api.alunos), apiRequest(api.disciplinas)]);
    const alunoOptions = alunos.map(a => `<option value="${a.matricula}">${escapeHtml(a.nome)} — ${a.matricula}</option>`).join('');
    const discOptions = disciplinas.map(d => `<option value="${d.Cod_disciplina}">${escapeHtml(d.nome)}</option>`).join('');
    const editing = matriculaAtual !== null;
    screenContent.innerHTML = `<div class="card p-3"><h5>${editing ? 'Editar matrícula' : 'Nova matrícula'}</h5><label class="form-label">Aluno</label><select id="mAluno" class="form-select mb-2"><option value="">Selecione um aluno</option>${alunoOptions}</select><label class="form-label">Disciplina</label><select id="mDisc" class="form-select mb-3"><option value="">Selecione uma disciplina</option>${discOptions}</select><button class="btn btn-primary" onclick="saveMatricula(${editing ? matriculaAtual : 'null'}, ${editing ? disciplinaAtual : 'null'})">Salvar</button> <button class="btn btn-secondary" onclick="showMatriculas()">Cancelar</button></div>`;
    if (editing) { document.getElementById('mAluno').value = String(matriculaAtual); document.getElementById('mDisc').value = String(disciplinaAtual); }
  } catch (error) { showError(error); }
}

async function saveMatricula(matriculaOriginal = null, disciplinaOriginal = null) {
  const matricula_aluno = Number(document.getElementById('mAluno').value);
  const Cod_disciplina_aluno = Number(document.getElementById('mDisc').value);
  if (!matricula_aluno || !Cod_disciplina_aluno) return alert('Selecione o aluno e a disciplina.');
  try {
    const editing = matriculaOriginal !== null;
    const url = editing ? `${api.matriculas}/${matriculaOriginal}/${disciplinaOriginal}` : api.matriculas;
    await apiRequest(url, { method: editing ? 'PUT' : 'POST', headers: authHeaders(), body: JSON.stringify({ matricula_aluno, Cod_disciplina_aluno }) });
    await showMatriculas(); showMessage(editing ? 'Matrícula atualizada com sucesso.' : 'Matrícula realizada com sucesso.');
  }
  catch (error) { showError(error); }
}

async function deleteMatricula(matricula, disciplina) {
  if (!confirm('Cancelar esta matrícula?')) return;
  try { await apiRequest(`${api.matriculas}/${matricula}/${disciplina}`, { method: 'DELETE', headers: authHeaders(false) }); await showMatriculas(); showMessage('Matrícula cancelada com sucesso.'); }
  catch (error) { showError(error); }
}

// RELATÓRIOS: três consultas SQL com JOIN
async function showRelatorios() {
  try {
    const [alunosDisciplinas, professoresDisciplinas, matriculasDetalhadas] = await Promise.all([
      apiRequest(`${api.consultas}/alunos-disciplinas`),
      apiRequest(`${api.consultas}/professores-disciplinas`),
      apiRequest(`${api.consultas}/matriculas-detalhadas`)
    ]);
    const table = (headers, rows) => `<div class="table-responsive"><table class="table table-sm table-striped"><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    screenContent.innerHTML = `<div class="card p-3"><h5>Relatórios e consultas SQL</h5><h6 class="mt-3">Alunos e disciplinas</h6>${table(['Matrícula', 'Aluno', 'Código', 'Disciplina'], alunosDisciplinas.map(r => [r.matricula, r.aluno, r.Cod_disciplina, r.disciplina]))}<h6 class="mt-3">Professores e disciplinas</h6>${table(['Código', 'Professor', 'Código', 'Disciplina'], professoresDisciplinas.map(r => [r.Cod_professor, r.professor, r.Cod_disciplina, r.disciplina]))}<h6 class="mt-3">Matrículas detalhadas</h6>${table(['Aluno', 'Email', 'Disciplina', 'Carga horária', 'Professor'], matriculasDetalhadas.map(r => [r.aluno, r.email, r.disciplina, r.carga_horaria, r.professor]))}</div>`;
  } catch (error) { showError(error); }
}

// Acrescenta a tela de relatórios sem remover os botões originais.
const reportsButton = document.createElement('button');
reportsButton.type = 'button';
reportsButton.className = 'btn btn-outline-secondary';
reportsButton.textContent = 'Relatórios';
reportsButton.onclick = showRelatorios;
document.querySelector('#dashboard .d-flex.justify-content-between > div').insertBefore(reportsButton, document.getElementById('btn-logout'));