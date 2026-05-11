const loginForm = document.getElementById('loginForm');
const mensagemErro = document.getElementById('mensagemErro');

loginForm.addEventListener('submit', function (event) {
  event.preventDefault();

  const usuario = document.getElementById('usuario').value.trim();
  const senha = document.getElementById('senha').value.trim();

  const usuarioCorreto = 'admin';
  const senhaCorreta = '1234';

  if (usuario === usuarioCorreto && senha === senhaCorreta) {
    localStorage.setItem('usuarioLogado', 'true');
    window.location.href = 'index.html';
  } else {
    mensagemErro.textContent = 'Usuário ou senha inválidos.';
  }
});