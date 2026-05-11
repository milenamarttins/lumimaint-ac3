const API_URL = 'http://localhost:3000';

document.addEventListener('DOMContentLoaded', () => {
  carregarPagina();
});

function carregarPagina() {
  if (document.getElementById('listaEquipamentos')) {
    carregarEquipamentos();
  }

  if (document.getElementById('listaChamados')) {
    carregarChamados();
    carregarEquipamentosSelectChamado();
  }
}

function logout() {
  localStorage.removeItem('usuarioLogado');
  window.location.href = 'login.html';
}

/* =========================
   EQUIPAMENTOS
========================= */

async function carregarEquipamentos() {
  const tbody = document.getElementById('listaEquipamentos');
  if (!tbody) return;

  tbody.innerHTML = `
    <tr>
      <td colspan="6" style="text-align:center; padding:24px;">
        Carregando equipamentos...
      </td>
    </tr>
  `;

  try {
    const response = await fetch(`${API_URL}/equipamentos`);
    const equipamentos = await response.json();

    if (!response.ok) throw new Error(equipamentos.erro || 'Erro ao buscar equipamentos.');

    tbody.innerHTML = '';

    if (!equipamentos.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-row">Nenhum equipamento cadastrado.</td></tr>`;
    } else {
      equipamentos.forEach((eq) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${eq.id}</td>
          <td>${eq.nome}</td>
          <td>${eq.tipo}</td>
          <td>${eq.patrimonio}</td>
          <td>${eq.localizacao}</td>
          <td>${badgeStatus(eq.status)}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    atualizarCardsEquipamentos(equipamentos);
  } catch (error) {
    console.error(error);
    tbody.innerHTML = `<tr><td colspan="6" class="empty-row">Erro ao carregar equipamentos.</td></tr>`;
  }
}

async function salvarEquipamento() {
  const nome        = document.getElementById('nome')?.value.trim();
  const tipo        = document.getElementById('tipo')?.value.trim();
  const patrimonio  = document.getElementById('patrimonio')?.value.trim();
  const localizacao = document.getElementById('localizacao')?.value.trim();
  const status      = document.getElementById('status')?.value;

  if (!nome || !tipo || !patrimonio || !localizacao || !status) {
    alert('Preencha todos os campos do equipamento.');
    return;
  }

  try {
    const response = await fetch(`${API_URL}/equipamentos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, tipo, patrimonio, localizacao, status })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.erro || 'Erro ao salvar equipamento.');

    document.getElementById('nome').value        = '';
    document.getElementById('tipo').value        = '';
    document.getElementById('patrimonio').value  = '';
    document.getElementById('localizacao').value = '';
    document.getElementById('status').value      = 'Ativo';

    carregarEquipamentos();
  } catch (error) {
    console.error(error);
    alert('Erro ao salvar equipamento.');
  }
}

function atualizarCardsEquipamentos(equipamentos) {
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set('totalEquipamentos', equipamentos.length);
  set('totalAtivos',       equipamentos.filter(e => e.status === 'Ativo').length);
  set('totalManutencao',   equipamentos.filter(e => e.status === 'Em manutenção').length);
  set('totalInativos',     equipamentos.filter(e => e.status === 'Inativo').length);
}

/* =========================
   CHAMADOS
========================= */

function toggleFormularioChamado() {
  const card = document.getElementById('formChamadoCard');
  if (!card) return;
  card.style.display = (card.style.display === 'none' || card.style.display === '') ? 'block' : 'none';
}

async function carregarEquipamentosSelectChamado() {
  const select = document.getElementById('equipamentoChamado');
  if (!select) return;

  try {
    const response    = await fetch(`${API_URL}/equipamentos`);
    const equipamentos = await response.json();

    if (!response.ok) throw new Error(equipamentos.erro || 'Erro ao carregar equipamentos.');

    select.innerHTML = '<option value="">Selecione um equipamento</option>';
    equipamentos.forEach((eq) => {
      const option    = document.createElement('option');
      option.value    = eq.id;
      option.textContent = `${eq.nome} - ${eq.patrimonio}`;
      select.appendChild(option);
    });
  } catch (error) {
    console.error(error);
    select.innerHTML = '<option value="">Erro ao carregar equipamentos</option>';
  }
}

async function carregarChamados() {
  const tbody = document.getElementById('listaChamados');
  if (!tbody) return;

  tbody.innerHTML = `<tr><td colspan="9" class="empty-row">Carregando chamados...</td></tr>`;

  try {
    const response = await fetch(`${API_URL}/chamados`);
    const chamados  = await response.json();

    if (!response.ok) throw new Error(chamados.erro || 'Erro ao buscar chamados.');

    tbody.innerHTML = '';

    if (!chamados.length) {
      tbody.innerHTML = `<tr><td colspan="9" class="empty-row">Nenhum chamado cadastrado.</td></tr>`;
    } else {
      chamados.forEach((c) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${c.id}</td>
          <td>${c.equipamento}</td>
          <td>${c.titulo}</td>
          <td>${c.descricao}</td>
          <td>${badgePrioridade(c.prioridade)}</td>
          <td>${badgeStatus(c.status)}</td>
          <td>${c.responsavel}</td>
          <td>${formatarData(c.data_abertura)}</td>
          <td>
            <div class="acoes">
              <select class="select-status-inline" onchange="atualizarStatusChamado(${c.id}, this.value)">
                <option value="Pendente"      ${c.status === 'Pendente'      ? 'selected' : ''}>Pendente</option>
                <option value="Em andamento"  ${c.status === 'Em andamento'  ? 'selected' : ''}>Em andamento</option>
                <option value="Finalizado"    ${c.status === 'Finalizado'    ? 'selected' : ''}>Finalizado</option>
              </select>
              <button class="btn-excluir" onclick="deletarChamado(${c.id})" title="Excluir chamado">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      });
    }

    atualizarCardsChamados(chamados);
  } catch (error) {
    console.error(error);
    tbody.innerHTML = `<tr><td colspan="9" class="empty-row">Erro ao carregar chamados.</td></tr>`;
  }
}

async function salvarChamado() {
  const equipamento_id = document.getElementById('equipamentoChamado')?.value;
  const titulo         = document.getElementById('tituloChamado')?.value.trim();
  const descricao      = document.getElementById('descricaoChamado')?.value.trim();
  const prioridade     = document.getElementById('prioridadeChamado')?.value;
  const status         = document.getElementById('statusChamado')?.value;
  const responsavel    = document.getElementById('responsavelChamado')?.value.trim();
  const data_abertura  = document.getElementById('dataChamado')?.value;

  if (!equipamento_id || !titulo || !descricao || !prioridade || !status || !responsavel || !data_abertura) {
    alert('Preencha todos os campos do chamado.');
    return;
  }

  try {
    const response = await fetch(`${API_URL}/chamados`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ equipamento_id, titulo, descricao, prioridade, status, responsavel, data_abertura })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.erro || 'Erro ao salvar chamado.');

    document.getElementById('equipamentoChamado').value = '';
    document.getElementById('tituloChamado').value      = '';
    document.getElementById('descricaoChamado').value   = '';
    document.getElementById('prioridadeChamado').value  = 'Média';
    document.getElementById('statusChamado').value      = 'Pendente';
    document.getElementById('responsavelChamado').value = '';
    document.getElementById('dataChamado').value        = '';

    carregarChamados();
    toggleFormularioChamado();
  } catch (error) {
    console.error(error);
    alert('Erro ao salvar chamado.');
  }
}

async function atualizarStatusChamado(id, novoStatus) {
  try {
    const response = await fetch(`${API_URL}/chamados/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: novoStatus })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.erro || 'Erro ao atualizar status.');

    // Recarrega para atualizar badges e contadores
    carregarChamados();
  } catch (error) {
    console.error(error);
    alert('Erro ao atualizar status do chamado.');
  }
}

async function deletarChamado(id) {
  const confirmado = confirm('Tem certeza que deseja excluir este chamado?');
  if (!confirmado) return;

  try {
    const response = await fetch(`${API_URL}/chamados/${id}`, { method: 'DELETE' });
    const data     = await response.json();

    if (!response.ok) throw new Error(data.erro || 'Erro ao excluir chamado.');

    carregarChamados();
  } catch (error) {
    console.error(error);
    alert('Erro ao excluir chamado.');
  }
}

function atualizarCardsChamados(chamados) {
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set('totalChamados',    chamados.length);
  set('totalPendentes',   chamados.filter(c => c.status === 'Pendente').length);
  set('totalFinalizados', chamados.filter(c => c.status === 'Finalizado').length);
}

/* =========================
   HELPERS
========================= */

function badgeStatus(status) {
  const map = {
    'Ativo':         'badge badge-ativo',
    'Em manutenção': 'badge badge-manutencao',
    'Inativo':       'badge badge-inativo',
    'Pendente':      'badge badge-pendente',
    'Em andamento':  'badge badge-andamento',
    'Finalizado':    'badge badge-finalizado',
  };
  return `<span class="${map[status] || 'badge'}">${status}</span>`;
}

function badgePrioridade(prioridade) {
  const map = {
    'Baixa': 'badge badge-baixa',
    'Média': 'badge badge-media',
    'Alta':  'badge badge-alta',
  };
  return `<span class="${map[prioridade] || 'badge'}">${prioridade}</span>`;
}

function formatarData(data) {
  if (!data) return '';
  const dt  = new Date(data);
  if (isNaN(dt.getTime())) return data;
  const dia = String(dt.getDate() + 1).padStart(2, '0');
  const mes = String(dt.getMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}/${dt.getFullYear()}`;
}