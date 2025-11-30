const API_URL = "http://localhost:3000/categorias";
const FAVORITOS_KEY = 'villaCetinaleFavoritos';
const USER_API_URL = "http://localhost:3000/usuarios"; 
const LOGGED_USER_KEY = "userLogado";

function debounce(func, delay) {
    let timeout;
    return function() {
        const context = this;
        const args = arguments;
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(context, args), delay);
    };
}

function getFavoritos() {
    const favoritos = localStorage.getItem(FAVORITOS_KEY);
    return favoritos ? JSON.parse(favoritos) : [];
}

function setFavoritos(favoritos) {
    localStorage.setItem(FAVORITOS_KEY, JSON.stringify(favoritos));
}

async function toggleFavorito(id, event) {
    if (event) {
        event.stopPropagation();
        event.preventDefault();
    }
    
    const user = getUsuarioLogado();

    if (!user) {
        alert('Você precisa estar logado para adicionar itens aos favoritos.');
        return;
    }

    const idString = String(id);
    let favoritos = user.favoritos || []; 
    const index = favoritos.indexOf(idString);

    if (index > -1) {
        favoritos.splice(index, 1);
        alert('Removido dos favoritos!');
    } else {
        favoritos.push(idString);
        alert('Adicionado aos favoritos!');
    }

    const usuarioAtualizado = {
        ...user, 
        favoritos: favoritos
    };
    
    try {
        const res = await fetch(`${USER_API_URL}/${user.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(usuarioAtualizado)
        });

        if (res.ok) {
            const updatedUser = await res.json();
            setUsuarioLogado(updatedUser); 
            
            if (document.getElementById('mainContentContainer')) {
                carregarCategorias(document.getElementById('campoPesquisa')?.value || "");
            }
            if (document.getElementById('favoritosContainer')) {
                carregarFavoritos();
            }
        } else {
            alert('Erro ao salvar favoritos no servidor.');
        }
    } catch (e) {
        console.error("Erro PUT no servidor:", e);
        alert('Erro de conexão ao salvar favoritos.');
    } 
}

async function carregarFavoritos() {
    const container = document.getElementById("favoritosContainer");
    if (!container) return;

    const user = getUsuarioLogado();
    const idsFavoritos = user ? user.favoritos || [] : [];
    container.innerHTML = "";

    if (idsFavoritos.length === 0) {
        if (user) {
            container.innerHTML = `<div class="alert alert-info" role="alert">Você ainda não possui itens favoritos. Adicione alguns na <a href="index.html" class="alert-link">página principal</a>!</div>`;
        } else {
             container.innerHTML = `<div class="alert alert-warning" role="alert">Você precisa fazer login para visualizar seus favoritos.</div>`;
        }
        return;
    }
    
    try {
        const res = await fetch(API_URL);
        const todasCategorias = await res.json();
        
        const favoritos = todasCategorias.filter(item => 
            idsFavoritos.includes(String(item.id))
        );
        
        let favoritosHTML = '<div class="row row-cols-1 row-cols-md-3 g-4">';

        favoritos.forEach(item => {
            const heartIcon = '❤️'; 
            
            favoritosHTML += `
                <div class="col">
                    <div class="card h-100 shadow-sm">
                        <div class="card-img-top-wrapper position-relative">
                            <img src="${item.imagem}" class="card-img-top" alt="${item.nome}" onerror="this.onerror=null;this.src='https://placehold.co/400x300/a89f92/ffffff?text=${item.nome.replace(' ', '+')}'">
                            
                            <a href="#" onclick="toggleFavorito('${item.id}', event)" class="position-absolute top-0 end-0 p-2 me-1 mt-1 fs-5 bg-white rounded-circle shadow-sm" style="z-index: 10;">
                                <span class="text-danger" aria-label="Remover dos favoritos">${heartIcon}</span>
                            </a>
                        </div>
                        <div class="card-body d-flex flex-column">
                            <span class="pill mb-2">${item.tipo}</span>
                            <h5 class="card-title">${item.nome}</h5>
                            <p class="card-text text-muted">${item.descricao}</p>
                            <div class="mt-auto">
                                <a href="detalhes.html?id=${item.id}" class="btn btn-outline-dark btn-sm">Ver detalhes</a>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });

        favoritosHTML += '</div>';
        container.innerHTML = favoritosHTML;

    } catch (err) {
        console.error("Erro ao carregar favoritos:", err);
        container.innerHTML = `<div class="alert alert-danger" role="alert">Erro ao carregar seus itens favoritos.</div>`;
    }
}

function agruparPor(array, key) {
    return array.reduce((acc, item) => {
        const group = item[key];
        if (!acc[group]) {
            acc[group] = [];
        }
        acc[group].push(item);
        return acc;
    }, {});
}

// Carrossel
async function carregarCarrossel() {
    const carouselInner = document.querySelector('#carouselExampleCaptions .carousel-inner');
    const carouselIndicators = document.querySelector('#carouselExampleCaptions .carousel-indicators');

    if (!carouselInner || !carouselIndicators) return;

    const IDS_DESTAQUE = ["1", "2", "5"];

    try {
        const res = await fetch(API_URL);
        const todasCategorias = await res.json();

        const itensCarrossel = todasCategorias
            .filter(item => IDS_DESTAQUE.includes(String(item.id)));
        let innerHTML = '';
        let indicatorsHTML = '';

        itensCarrossel.forEach((item, index) => {
            const isActive = index === 0 ? 'active' : '';
            indicatorsHTML += `
                <button type="button"
                    data-bs-target="#carouselExampleCaptions"
                    data-bs-slide-to="${index}"
                    class="${isActive}"
                    aria-current="${index === 0 ? 'true' : 'false'}"
                    aria-label="Slide ${index + 1}">
                </button>
            `;
            innerHTML += `
                <div class="carousel-item ${isActive}">
                    <img src="${item.imagem}" class="d-block w-100 carousel-img" alt="${item.nome}" onerror="this.onerror=null;this.src='https://placehold.co/1200x500/a89f92/ffffff?text=${item.nome.replace(' ', '+')}'">
                    <div class="carousel-caption d-none d-md-block">
                        <h5>${item.nome}</h5>
                        <a class="nav-link" href="detalhes.html?id=${item.id}">
                            <p>${item.descricao}</p>
                        </a>
                    </div>
                </div>
            `;
        });

        carouselInner.innerHTML = innerHTML;
        carouselIndicators.innerHTML = indicatorsHTML;

    } catch (err) {
        console.error("Erro ao carregar o carrossel:", err);
        carouselInner.innerHTML = '<div class="alert alert-danger" role="alert">Erro ao carregar dados do carrossel. Verifique a API.</div>';
    }
}

//cards
async function carregarCategorias(termoBusca = "") {
    try {
        const res = await fetch(API_URL);
        let itens = await res.json();

        const mainContainer = document.getElementById("mainContentContainer");
        if (!mainContainer) return; 
        
        mainContainer.innerHTML = ""; 

        const userLogado = getUsuarioLogado(); 
        let favoritosAtuais = getFavoritos(); 
        if (userLogado && userLogado.favoritos) {
            favoritosAtuais = userLogado.favoritos; 
        }

        const termo = termoBusca.toLowerCase().trim();
        if (termo) {
            itens = itens.filter(item => {
                const nome = item.nome.toLowerCase();
                const descricao = item.descricao.toLowerCase();
                const tipo = item.tipo.toLowerCase();
                return nome.includes(termo) || descricao.includes(termo) || tipo.includes(termo);
            });
            
            if (itens.length === 0) {
                mainContainer.innerHTML = `<div class="alert alert-warning my-4" role="alert">Nenhum resultado encontrado para **"${termoBusca}"**. Tente um termo diferente.</div>`;
                return;
            }
        }

        const gruposPorTipo = agruparPor(itens, 'tipo');

        const descricoesCategoria = {
            "Eventos": "O cenário perfeito para celebrações inesquecíveis. Realize seu casamento, aniversário ou evento corporativo em nossos salões históricos e nos famosos jardins renascentistas.",
            "Gastronomia": "Uma experiência culinária inesquecível com o melhor da cozinha toscana, vinhos da própria Villa e azeites artesanais.",
            "Hospedagem": "Suites luxuosas e ambientes clássicos. Experimente o charme e a tranquilidade de hospedar-se em uma autêntica Villa italiana."
        };

        for (const tipo in gruposPorTipo) {
            const itensDoTipo = gruposPorTipo[tipo];
            const descricaoBase = descricoesCategoria[tipo] || `Descubra mais sobre ${tipo} na Villa Cetinale.`;

            let categoriaHTML = `
                <div class="mb-5 categoria-bloco">
                    <h3 class="section-title">${tipo}</h3>
                    <p class="lead text-muted mb-4">${descricaoBase}</p>
                    
                    <div class="row row-cols-1 row-cols-md-4 g-4 cards-grupo">
            `;

            itensDoTipo.forEach(item => {
                const isFavorito = favoritosAtuais.includes(String(item.id));
                const heartClass = isFavorito ? 'text-danger' : 'text-secondary'; 
                const heartIcon = isFavorito ? '❤️' : '🤍';
                
                const botaoFavoritoHTML = userLogado 
                    ? `<a href="#" onclick="toggleFavorito('${item.id}', event)" class="position-absolute top-0 end-0 p-2 me-1 mt-1 fs-5 bg-white rounded-circle shadow-sm" style="z-index: 10;">
                          <span class="${heartClass}" aria-label="${isFavorito ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}">${heartIcon}</span>
                       </a>`
                    : '';

                categoriaHTML += `
                    <div class="col">
                        <div class="card h-100 shadow-sm">
                            <!-- Fallback de imagem -->
                            <div class="card-img-top-wrapper position-relative">
                                <img src="${item.imagem}" class="card-img-top" alt="${item.nome}" onerror="this.onerror=null;this.src='https://placehold.co/400x300/a89f92/ffffff?text=${item.nome.replace(' ', '+')}'">
                                <a href="#" onclick="toggleFavorito('${item.id}', event)" class="position-absolute top-0 end-0 p-2 me-1 mt-1 fs-5 bg-white rounded-circle shadow-sm" style="z-index: 10;">
                                    <span class="${heartClass}" aria-label="${isFavorito ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}">${heartIcon}</span>
                                </a>
                            </div>
                            <div class="card-body d-flex flex-column">
                                <span class="pill mb-2">${item.tipo}</span>
                                <h5 class="card-title">${item.nome}</h5>
                                <p class="card-text text-muted">${item.descricao}</p>
                                <div class="mt-auto">
                                    <a href="detalhes.html?id=${item.id}" class="btn btn-outline-dark btn-sm">Ver detalhes</a>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });

            categoriaHTML += `
                    </div> 
                </div> 
                <hr>
            `;
            mainContainer.innerHTML += categoriaHTML;
        }

    } catch (err) {
        console.error("Erro ao carregar categorias:", err);
        document.getElementById("mainContentContainer").innerHTML = `<div class="alert alert-danger" role="alert">Não foi possível carregar os dados. Verifique o JSON Server e o console para detalhes.</div>`;
    }
}

function inicializarBusca() {

    const campoBusca = document.getElementById('campoPesquisa');
    const btnBusca = document.getElementById('btnPesquisar');

    if (campoBusca) {
        const buscaAtrasada = debounce(() => {
            carregarCategorias(campoBusca.value);
        }, 300); 
        campoBusca.addEventListener('input', () => {
            if (campoBusca.value.trim() === "") {
                carregarCategorias(); 
            } else {
                buscaAtrasada(); 
            }
        }); 
        campoBusca.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') {
                carregarCategorias(campoBusca.value);
            }
        });
    }
    if (btnBusca && campoBusca) {
        btnBusca.addEventListener('click', () => {
             carregarCategorias(campoBusca.value);
        });
    }
}

// mostra detalhe por id 
async function carregarDetalhes() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    if (!id) return;

    try {
        const res = await fetch(`${API_URL}/${id}`);
        if (!res.ok) throw new Error("Erro ao buscar categoria");
        const cat = await res.json();

        const area = document.getElementById("detailArea");
        area.innerHTML = `
            <div class="detail-hero mb-5">
                <div>
                    <!-- Imagem com fallback/placeholder -->
                    <img src="${cat.imagem}" class="img-fluid rounded mb-4" alt="${cat.nome}" onerror="this.onerror=null;this.src='https://placehold.co/600x400/a89f92/ffffff?text=${cat.nome.replace(' ', '+')}'">
                </div>
                <div>
                    <h2 class="brand">${cat.nome}</h2>
                    <p class="text-muted">${cat.descricao}</p>
                    <hr>
                    <h5>Categoria: ${cat.tipo}</h5>
                    <p>${cat.descricaodetalhada}</p>
                    <a href="index.html" class="btn btn-outline-primary mt-3">Voltar</a>
                </div>
            </div>

            <section class="mt-5">
                <h4>Outras Experiências</h4>
                <div class="row row-cols-1 row-cols-md-4 g-4" id="galleryArea"></div>
            </section>
        `;

        // mostrar galeria
        const resOutros = await fetch(API_URL);
        const todas = await resOutros.json();

        const outras = todas.filter(c => String(c.id) !== String(id));
        const gallery = document.getElementById("galleryArea");

        gallery.innerHTML = outras.map(a => `
            <div class="col">
                <div class="card h-100 shadow-sm">
                    <img src="${a.imagem}" class="card-img-top" alt="${a.nome}" onerror="this.onerror=null;this.src='https://placehold.co/400x300/a89f92/ffffff?text=${a.nome.replace(' ', '+')}'">
                    <div class="card-body p-2 text-center">
                        <h6 class="card-title mb-0">${a.nome}</h6>
                        <p class="text-muted small">${a.tipo}</p>
                        <a href="detalhes.html?id=${a.id}" class="stretched-link"></a>
                    </div>
                </div>
            </div>
        `).join('');

    } catch (err) {
        console.error("Erro ao carregar detalhes:", err);
    }
}

//Calendario
async function carregarCalendarioEventos() {
    const calendarEl = document.getElementById('calendar');
    if (!calendarEl) return;

    try {
        const res = await fetch(API_URL);
        const todasCategorias = await res.json();
        const eventosDaVilla = todasCategorias
            .filter(item => item.tipo === 'Eventos' && item.dataEvento)
            .map(item => ({
                title: item.nome, 
                start: item.dataEvento, 
                id: item.id, 
                color: '#3e4733', 
                url: `detalhes.html?id=${item.id}` 
            }));

        const calendar = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth', 
            locale: 'pt-br', 
            initialDate: '2025-12-01', 
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,listWeek'
            },
            buttonText: {
                today: 'Hoje',
                month: 'Mês',
                week: 'Semana',
                list: 'Lista'
            },
            events: eventosDaVilla, 
            eventClick: function(info) {
                if (info.event.url) {
                    window.location.href = info.event.url;
                    return false; 
                }
            },
            eventDidMount: function(info) {
                info.el.title = info.event.title;
            },
            dayMaxEvents: true 
        });

        calendar.render();

    } catch (err) {
        console.error("Erro ao carregar o calendário:", err);
        calendarEl.innerHTML = '<div class="alert alert-danger" role="alert">Erro ao carregar os dados dos eventos. Verifique a conexão com o JSON Server.</div>';
    }
}

//Login
function getUsuarioLogado() {
    const userJson = sessionStorage.getItem(LOGGED_USER_KEY);
    return userJson ? JSON.parse(userJson) : null;
}

function setUsuarioLogado(user) {
    sessionStorage.setItem(LOGGED_USER_KEY, JSON.stringify(user));
}

function logoutUser(event) {
    if(event) event.preventDefault();
    sessionStorage.removeItem(LOGGED_USER_KEY);
    alert('Sessão encerrada com sucesso!');
    window.location.href = 'index.html'; 
}

//Cadastro de Novo Usuário 
async function addUser(nome, email, senha) {
    const checkRes = await fetch(`${USER_API_URL}?email=${email}`);
    const existingUsers = await checkRes.json();
    
    if (existingUsers.length > 0) {
        alert('Erro: Este e-mail já está cadastrado.');
        return false;
    }

    const newUser = { nome: nome, email: email, senha: senha, favoritos: [] };

    try {
        const postRes = await fetch(USER_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newUser)
        });
        return postRes.ok;
    } catch (e) {
        alert('Erro de conexão ao tentar cadastrar.');
        return false;
    }
}

// Login de Usuário 
async function loginUser(email, senha) {
    try {
        const res = await fetch(`${USER_API_URL}?email=${email}&senha=${senha}`);
        const usuarios = await res.json();

        if (usuarios.length === 1) {
            const user = usuarios[0];
            setUsuarioLogado(user); 
            return user;
        }
        return null;
    } catch (e) {
        console.error('Erro de conexão ao tentar login:', e);
        return null;
    }
}

const processaFormLogin = async (event) => {                
    event.preventDefault();
    var email = document.getElementById('username').value; 
    var senha = document.getElementById('password').value;
    
    const user = await loginUser(email, senha); 

    if (user) {
        alert('Login bem-sucedido! Bem-vindo(a), ' + user.nome);
        window.location.href = 'index.html'; 
    } else {
        alert('Usuário ou senha incorretos.'); 
    }
}

const salvaNovoUsuario = async () => {
    let nome  = document.getElementById('txt_nome').value;
    let email  = document.getElementById('txt_email').value;
    let senha  = document.getElementById('txt_senha').value; 
    let senha2 = document.getElementById('txt_senha2').value;
    if (senha != senha2) {
        alert ('As senhas informadas não conferem.'); 
        return;
    }
    const sucesso = await addUser(nome, email, senha); 
    if (sucesso) {
        alert ('Usuário salvo com sucesso. Prossiga com o login.'); 
        const modalElement = document.getElementById('loginModal');
        const modal = bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
        modal.hide(); 
        
        document.getElementById('txt_nome').value = '';
        document.getElementById('txt_email').value = '';
        document.getElementById('txt_senha').value = ''; 
        document.getElementById('txt_senha2').value = '';
    }
};

function atualizarInterfaceLogin() {
    const user = getUsuarioLogado();
    const navUl = document.querySelector('.site-header nav ul');

    const homeLi = navUl.querySelector('li:first-child');
    if (homeLi) {
        let nextSibling = homeLi.nextElementSibling;
        while (nextSibling) {
            const temp = nextSibling.nextElementSibling;
            navUl.removeChild(nextSibling);
            nextSibling = temp;
        }
    }

    let menuHTML = '';

    if (user) {
        // Usuário logado
        menuHTML += `
            <li class="nav-item"><a class="nav-link" href="favoritos.html">Favoritos</a></li>
        `;
        
        // APENAS para administradores
        if (user.isAdmin) {
             menuHTML += `<li class="nav-item"><a class="nav-link" href="cadastro_categorias.html">Cadastro</a></li>`;
        }
        
        // Opção de Logout
        menuHTML += `
            <li class="nav-item"><a class="nav-link text-danger" href="#" onclick="logoutUser(event)">Logout</a></li>
        `;
    } else {
        // Usuário deslogado
        menuHTML += `
            <li class="nav-item"><a class="nav-link" href="login.html">Login</a></li>
        `;
    }
    
    navUl.innerHTML += menuHTML;
}

// CRUD de categorias 
async function inicializarCRUD() {
    const user = getUsuarioLogado();
    if (!user || !user.isAdmin) {
        alert('Acesso negado. Você precisa ser um administrador para gerenciar o cadastro.');
        window.location.href = 'index.html'; 
        return; 
    }

    const form = document.getElementById("formCategoria");
    const lista = document.getElementById("listaCategorias");
    const btnAtualizar = document.getElementById("btnAtualizar");
    const btnExcluir = document.getElementById("btnExcluir");
    
    const statusMessage = document.createElement("p");
    statusMessage.className = "mt-3";
    const formParent = form.parentNode;
    if(formParent) formParent.insertBefore(statusMessage, form.nextSibling);

    let categoriaSelecionada = null;

    function exibirStatus(msg, isError = false) {
        statusMessage.className = `mt-3 fw-bold ${isError ? 'text-danger' : 'text-success'}`;
        statusMessage.textContent = msg;
        setTimeout(() => statusMessage.textContent = '', 4000);
    }

    async function listar() {
        try {
            const res = await fetch(API_URL);
            const categorias = await res.json();
            lista.innerHTML = "";

            categorias.forEach(cat => {
                const li = document.createElement("li");
                li.className = "list-group-item d-flex justify-content-between align-items-center";
                li.innerHTML = `
                    <div>
                        <strong>${cat.nome}</strong>
                    </div>
                    <button class="btn btn-sm btn-outline-primary">Selecionar</button>
                `;
                li.querySelector("button").addEventListener("click", () => selecionar(cat));
                lista.appendChild(li);
            });
        } catch (error) {
            console.error("Erro ao listar categorias:", error);
            lista.innerHTML = `<li class="list-group-item text-danger">Erro ao carregar lista. Verifique a API.</li>`;
        }
    }

    // Selecionar para editar/excluir 
    function selecionar(cat) {
        categoriaSelecionada = cat;
        // Preenche os campos do formulário
        document.getElementById("tipo").value = cat.tipo;
        document.getElementById("nome").value = cat.nome;
        document.getElementById("descricao").value = cat.descricao;
        document.getElementById("descricaodetalhada").value = cat.descricaodetalhada || "";
        document.getElementById("imagem").value = cat.imagem;
        exibirStatus(`Item '${cat.nome}' selecionado para edição.`);
    }

    // POST
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const tipo = document.getElementById("tipo").value;
        const novaCat = {
            tipo: tipo,
            nome: document.getElementById("nome").value,
            descricao: document.getElementById("descricao").value,
            descricaodetalhada: document.getElementById("descricaodetalhada").value,
            imagem: document.getElementById("imagem").value,
        };
        try {
            await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(novaCat)
            });
            exibirStatus("Item cadastrado com sucesso!");
            form.reset();
            listar();
        } catch (error) {
             exibirStatus("Erro ao cadastrar. Verifique o console.", true);
             console.error("Erro POST:", error);
        }
    });

    // PUT
    btnAtualizar.addEventListener("click", async () => {
        if (!categoriaSelecionada) return exibirStatus("Selecione um item primeiro!", true);
        const tipo = document.getElementById("tipo").value;
        const atualizada = {
            tipo: tipo,
            nome: document.getElementById("nome").value,
            descricao: document.getElementById("descricao").value,
            descricaodetalhada: document.getElementById("descricaodetalhada").value,
            imagem: document.getElementById("imagem").value,
        };
        try {
            await fetch(`${API_URL}/${categoriaSelecionada.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(atualizada)
            });
            exibirStatus("Item atualizado com sucesso!");
            form.reset();
            categoriaSelecionada = null;
            listar();
        } catch (error) {
             exibirStatus("Erro ao atualizar. Verifique o console.", true);
             console.error("Erro PUT:", error);
        }
    });

    // DELETE
    btnExcluir.addEventListener("click", async () => {
        if (!categoriaSelecionada) return exibirStatus("Selecione um item primeiro!", true);

        if (!confirm('Você tem certeza que deseja excluir este item?')) {
            exibirStatus("Exclusão cancelada.", false);
            return;
        }

        try {
            await fetch(`${API_URL}/${categoriaSelecionada.id}`, { method: "DELETE" });
            exibirStatus("Item excluído com sucesso!");
            form.reset();
            categoriaSelecionada = null;
            listar();
        } catch (error) {
             exibirStatus("Erro ao excluir. Verifique o console.", true);
             console.error("Erro DELETE:", error);
        }
    });

    listar();
}

if (typeof window !== 'undefined') {
    window.carregarDetalhes = carregarDetalhes;
    window.inicializarCRUD = inicializarCRUD;
    window.carregarCategorias = carregarCategorias; 
    window.carregarFavoritos = carregarFavoritos; 
    window.toggleFavorito = toggleFavorito;
    window.inicializarBusca = inicializarBusca; 
    window.debounce = debounce; 
    window.carregarFullCalendar = carregarCalendarioEventos;
}