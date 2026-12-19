import { test, expect } from '@playwright/test';
import { bahiaDate } from '../../src/lib/bookingRules.js';
const id = '11111111-1111-4111-8111-111111111111';
const serviceId = '44444444-4444-4444-8444-444444444444';
const tomorrow = new Date(bahiaDate() + 'T12:00:00'); tomorrow.setDate(tomorrow.getDate() + 1);
const day = bahiaDate(tomorrow);
test.beforeEach(async ({page}) => {
    await page.route('**/*', route => ['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
});

async function mockBackend(page, { admin = false, developer = false, favorite = false, failBooking = false, failService = false, failLogout = false, flagged = false, chemical = false, failOverride = false, failConfirmation = false, priorityList = false } = {}) {
    const state = { mutations: [], apps: [], signedOut: false, failLogout, failConfirmation, config: {nomeNegocio:'PIXICO Barber',whatsappNumero:'5571994096863',endereco:'Salvador',blacklistBehavior:'approval'} };
    const payload = Buffer.from(JSON.stringify({sub:id,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated'})).toString('base64url');
    state.accessToken = 'eyJhbGciOiJIUzI1NiJ9.'+payload+'.test-signature';
    const authUser = { id, email: 'teste@example.invalid', aud: 'authenticated', role: 'authenticated',
        user_metadata: { role: 'admin', nome: 'Metadados não confiáveis' } };
    const profile = { id, nome: 'Cliente', sobrenome: 'Teste', role: admin ? 'admin' : 'client', is_developer: developer, favorito: favorite, whatsapp: '5571999990000', foto_url: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', criado_em: '2026-01-01T12:00:00Z' };
    const service = { id: serviceId, nome: 'Corte', descricao_curta: 'Corte de teste', preco: 60, duracao: 45,
        categoria: 'corte', status: 'ativo', ordem: 1, visivel_home: true, visivel_cliente: true, visivel_agendamento: true };
    if (chemical) Object.assign(service,{nome:typeof chemical==='string'?chemical:'Platinado',descricao_curta:'Químico de teste',preco:chemical==='Luzes'?80:100,duracao:null,confirmacao_manual:true,aplicacao_minutos:15});
    if (flagged) state.apps.push({id:'55555555-5555-4555-8555-555555555555',cliente_id:id,servico_id:serviceId,data:day,faixa_inicio:'09:00',faixa_fim:'09:45',status:'pendente',servico_nome_reservado:'Corte',preco_reservado:60,profiles:profile,services:service});
    if (flagged && chemical) Object.assign(state.apps[0],{servico_nome_reservado:service.nome,preco_reservado:service.preco,status:'solicitado',faixa_fim:null,confirmacao_manual:true});
    state.overrides=[];
    await page.route('http://127.0.0.1:54321/**', async route => {
        const req = route.request(), url = new URL(req.url());
        const path = url.pathname, method = req.method();
        if (method !== 'GET' && method !== 'OPTIONS') {
            const contentType = req.headers()['content-type'] || '';
            const body = contentType.includes('application/json') ? req.postDataJSON() : req.postData();
            state.mutations.push({ path, method, body });
        }
        let response = {}, status = 200;
        const offset = Number(url.searchParams.get('offset') || 0);
        if (path.startsWith('/storage/v1/object/pixico-registration/pending/')) {
            response = { Key: path.replace('/storage/v1/object/', '') };
        } else if (path.endsWith('/token')) {
            response = { access_token: state.accessToken, refresh_token: 'local-test-refresh',
                token_type: 'bearer', expires_in: 3600, user: authUser };
        } else if (path.endsWith('/signup')) response = { user: authUser };
        else if (path.endsWith('/user')) response = authUser;
        else if (path.endsWith('/logout')) { state.signOutScope = url.searchParams.get('scope'); if (state.failLogout) { status=500; response={message:'temporary outage'}; } else { state.signedOut = true; status = 204; } }
        else if (path.endsWith('/recover')) response = {};
        else if (path.endsWith('/profiles')) response = method === 'GET' ? profile : { id };
        else if (path.endsWith('/get_admin_clients')) response = priorityList ? [
            { ...profile, id:'66666666-6666-4666-8666-666666666666', nome:'Comum', role:'client', favorito:false, tags:[], blacklist:false },
            { ...profile, id:'77777777-7777-4777-8777-777777777777', nome:'VIP', role:'client', favorito:true, tags:[], blacklist:false }
        ] : [{ ...profile, role:'client', favorito:flagged, tags:[], blacklist:flagged }];
        else if (path.endsWith('/services')) { if (method !== 'GET' && failService) { status=503; response={message:'upstream unavailable'}; } else response=[service]; }
        else if (path.endsWith('/schedule_config')) response = [{ id:true, data:{ diasFuncionamento:[0,1,2,3,4,5,6], horarioInicio:'09:00',horarioFim:'20:00',intervaloAlmoco:{inicio:'13:00',fim:'15:30'},duracaoSlot:15,bloqueiosEspeciais:[],ferias:[] } }];
        else if (path.endsWith('/business_settings')) { if (method === 'PATCH') state.config = req.postDataJSON().data; response = [{id:true,data:state.config}]; }
        else if (path.endsWith('/day_overrides')) {
            if (method==='POST' && failOverride) {status=400;response={code:'P0001',message:'Regra invalida agendamento existente. Remarque ou cancele antes de alterar.'};}
            else if(method==='POST') {const row=req.postDataJSON();state.overrides=Array.isArray(row)?row:[row];response=row;}
            else if(method==='DELETE') {state.overrides=[];response=[];}
            else response=state.overrides;
        }
        else if (path.endsWith('/get_month_availability')) {
            const params = req.postDataJSON();
            const first = new Date(params.p_month + 'T12:00:00Z');
            const month = first.getUTCMonth();
            response = [];
            for (let offset = 0; offset < 31; offset++) {
                const cursor = new Date(first);
                cursor.setUTCDate(cursor.getUTCDate() + offset);
                if (cursor.getUTCMonth() !== month) break;
                response.push({ day: cursor.toISOString().slice(0, 10), available: true });
            }
        }
        else if (path.endsWith('/get_available_slots')) response = [{id:'09:00',inicio:'09:00',fim:chemical?null:'09:45',disponivel:true}];
        else if (path.endsWith('/get_admin_appointments')) response = state.apps;
        else if (path.endsWith('/get_suggestion_slots')) response = [{id:'11:00',inicio:'11:00',fim:'11:45',disponivel:true}];
        else if (path.endsWith('/get_edit_slots')) response = [
            {id:'09:30',inicio:'09:30',fim:'10:15',disponivel:true},
            {id:'10:00',inicio:'10:00',fim:'10:45',disponivel:false}
        ];
        else if (path.endsWith('/client_change_appointment')) {
            const body = req.postDataJSON();
            const old = state.apps.find(a => a.id === body.p_appointment);
            if (!old) {status=404;response={code:'P0001',message:'Agendamento não encontrado.'};}
            else {
                old.status='cancelado_cliente';
                const newId='77777777-7777-4777-8777-777777777777';
                state.apps.push({...old,id:newId,servico_id:body.p_service,data:body.p_date,faixa_inicio:body.p_start,faixa_fim:'10:15',status:'pendente'});
                response=newId;
            }
        }
        else if (path.endsWith('/appointments')) {
            if (method === 'POST') {
                if (failBooking) { status = 409; response = {code:'23P01',message:'conflict'}; }
                else { const a = {id:'55555555-5555-4555-8555-555555555555', ...req.postDataJSON(), confirmacao_manual:!!chemical,servico_nome_reservado:service.nome,preco_reservado:service.preco,profiles:profile,services:service}; state.apps.push(a); response = a; }
            } else if (method === 'PATCH') {
                if(state.failConfirmation && req.postDataJSON().status==='confirmado') {status=409;response={code:'23P01',message:'conflict'};}
                else {Object.assign(state.apps[0],req.postDataJSON());response=state.apps[0];}
            }
            else response = state.apps;
        } else response = [];
        if (offset > 0 && Array.isArray(response)) response = [];
        await route.fulfill({status,contentType:'application/json',body:status === 204 ? undefined : JSON.stringify(response)});
    });
    return state;
}
async function login(page) {
    await page.goto('/login');
    await page.locator('input[name=email]').fill('teste@example.invalid');
    await page.locator('input[name=senha]').fill('LocalTest123!');
    await page.getByRole('button',{name:'Entrar',exact:true}).click();
}

async function chooseBooking(page) {
    await page.goto('/agendar');
    await page.getByRole('button',{name:/Corte de teste/}).click();
    await page.locator('.date[data-date="'+day+'"]').click();
    await page.getByRole('button',{name:'09:00 — 09:45',exact:true}).click();
}

test('regular client sees a fourteen-day booking horizon', async ({page}) => {
    await mockBackend(page);
    await login(page); await expect(page).toHaveURL(/\/painel$/);
    await page.goto('/agendar');
    await page.getByRole('button',{name:/Corte de teste/}).click();
   const last=new Date(bahiaDate()+'T12:00:00');last.setDate(last.getDate()+14)
   await expect(page.getByText('Agenda aberta até '+bahiaDate(last).split('-').reverse().join('/'))).toBeVisible()
   const next=page.getByRole('button',{name:'Próximos dias'})
   await expect(next).toBeEnabled()
   for(let i=0;i<2;i++)await next.click()
   await expect(next).toBeDisabled()
   await expect(page.locator('.date').last()).toHaveAttribute('data-date',bahiaDate(last))
});

test('developer client can navigate past the fourteen-day horizon', async ({page}) => {
    await mockBackend(page,{developer:true});
    await login(page); await expect(page).toHaveURL(/\/painel$/);
    await page.goto('/agendar');
    await page.getByRole('button',{name:/Corte de teste/}).click();
   const last=new Date(bahiaDate()+'T12:00:00');last.setDate(last.getDate()+59)
   await expect(page.getByText('Agenda aberta até '+bahiaDate(last).split('-').reverse().join('/'))).toBeVisible()
   const next=page.getByRole('button',{name:'Próximos dias'})
   await expect(next).toBeEnabled()
   for(let i=0;i<11;i++)await next.click()
   await expect(next).toBeDisabled()
   await expect(page.locator('.date').last()).toHaveAttribute('data-date',bahiaDate(last))
});

for (const chemical of ['Platinado','Luzes']) test(`${chemical} request has variable duration, null end and no reservation guarantee`,async({page})=>{
    const state=await mockBackend(page,{chemical}); await login(page); await expect(page).toHaveURL(/\/painel$/);
    await page.goto('/agendar');
    await expect(page.getByRole('button',{name:new RegExp(chemical)})).toContainText('Duração variável');
    await page.getByRole('button',{name:new RegExp(chemical)}).click();
    await expect(page.getByRole('note')).toContainText('Este pedido não reserva uma vaga');
    await page.locator('.date[data-date="'+day+'"]').click();
    await page.getByRole('button',{name:'09:00 — a definir',exact:true}).click();
    await page.getByRole('button',{name:'Confirmar Solicitação'}).click();
    await expect(page.getByRole('heading',{name:/Solicitação.*Enviada/})).toBeVisible();
    const body=state.mutations.find(m=>m.path.endsWith('/appointments')).body;
    expect(body.status).toBe('solicitado');expect(body.faixa_fim).toBeNull();
    await page.goto('/painel');
    await expect(page.getByText('Solicitação química · sem reserva',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Cancelar',exact:true}).click();
    await page.getByRole('button',{name:'Confirmar cancelamento'}).click();
    await expect(page.getByText('Cancelado',{exact:true})).toBeVisible();
});

for (const chemical of ['Platinado','Luzes']) test(`admin validates and confirms the full ${chemical} occupation`,async({page})=>{
    await page.setViewportSize({width:chemical==='Platinado'?320:390,height:844});
    const state=await mockBackend(page,{admin:true,flagged:true,chemical}); await login(page);await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/agendamentos');
    await expect(page.locator('.booking-line').getByText('Solicitação química · sem reserva',{exact:true})).toBeVisible();
    await page.locator('.booking-line .bookingRow').first().click();
    await page.getByRole('button',{name:'Aprovar',exact:true}).click();
    await expect.poll(()=>page.getByRole('dialog').evaluate(el=>el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
    await expect(page.getByRole('button',{name:'Fechar',exact:true})).toBeInViewport();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await expect(page.getByText(/incluindo processamento e lavagem/)).toBeVisible();
    await page.getByLabel('Fim ocupado').fill('09:15');
    await page.getByRole('button',{name:'Confirmar Aprovação'}).click();
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText('30 a 480 minutos');
    expect(state.mutations.filter(m=>m.path.endsWith('/appointments')&&m.method==='PATCH')).toHaveLength(0);
    await page.getByLabel('Fim ocupado').fill('12:00');
    await page.screenshot({path:'test-results/chemical-confirmation-mobile.png',fullPage:true});
    await page.getByRole('button',{name:'Confirmar Aprovação'}).click();
    await expect(page.getByRole('heading',{name:'Aprovar Agendamento'})).toHaveCount(0);
    const body=state.mutations.find(m=>m.path.endsWith('/appointments')&&m.method==='PATCH').body;
    expect(body).toMatchObject({status:'confirmado',data:day,faixa_inicio:'09:00',faixa_fim:'12:00'});
});

test('admin saves multiple work intervals and arbitrary blocks; failed rules preserve editor',async({page})=>{
    const state=await mockBackend(page,{admin:true,failOverride:true});await login(page);await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/disponibilidade');
    await page.locator('.date[data-date="'+day+'"]').click();
    await page.getByText('Personalizar expediente e pausas').click();
    await page.getByLabel('Trabalho 1 inicio').fill('08:00');
    await page.getByRole('button',{name:'+ Bloqueio',exact:true}).click();
    await page.getByLabel('Bloqueio 1 inicio').fill('10:07');await page.getByLabel('Bloqueio 1 fim').fill('10:22');
    await page.getByRole('button',{name:'+ Bloqueio',exact:true}).click();
    await page.getByLabel('Bloqueio 2 inicio').fill('16:03');await page.getByLabel('Bloqueio 2 fim').fill('16:18');
    await page.getByRole('button',{name:'Salvar exceção',exact:true}).click();
    await expect(page.getByRole('alert')).toContainText('Remarque ou cancele');
    await expect(page.getByLabel('Trabalho 1 inicio')).toHaveValue('08:00');
    await page.setViewportSize({width:390,height:844});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:'test-results/date-override-mobile.png',fullPage:true});
    const body=state.mutations.find(m=>m.path.endsWith('/day_overrides')).body;
    expect(body.value.intervalos).toHaveLength(2);expect(body.value.bloqueios).toEqual([{inicio:'10:07',fim:'10:22'},{inicio:'16:03',fim:'16:18'}]);
});

test('chemical confirmation conflict preserves full occupation and permits a deliberate retry',async({page})=>{
    const state=await mockBackend(page,{admin:true,flagged:true,chemical:'Luzes',failConfirmation:true});
    await login(page);await expect(page).toHaveURL(/\/admin$/);await page.goto('/admin/agendamentos');
    await page.locator('.booking-line .bookingRow').first().click();
    await page.getByRole('button',{name:'Aprovar',exact:true}).click();
    await page.getByLabel('Fim ocupado').fill('12:00');
    await page.getByRole('button',{name:'Confirmar Aprovação'}).click();
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Escolha outro');
    await expect(page.getByLabel('Fim ocupado')).toHaveValue('12:00');
    expect(state.apps[0].status).toBe('solicitado');
    state.failConfirmation=false;
    await page.getByLabel('Início ocupado').fill('15:30');await page.getByLabel('Fim ocupado').fill('18:00');
    await page.getByRole('button',{name:'Confirmar Aprovação'}).click();
    await expect(page.getByRole('heading',{name:'Aprovar Agendamento'})).toHaveCount(0);
    expect(state.apps[0]).toMatchObject({status:'confirmado',faixa_inicio:'15:30',faixa_fim:'18:00'});
});

test('restoring a saved date exception refreshes the editor to the actual defaults',async({page})=>{
    const state=await mockBackend(page,{admin:true});await login(page);await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/disponibilidade');
    await page.locator('.date[data-date="'+day+'"]').click();
    await page.getByText('Personalizar expediente e pausas').click();
    await page.getByLabel('Trabalho 1 inicio').fill('08:00');
    await page.getByRole('button',{name:'Salvar exceção',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('Exceção salva');
    expect(state.overrides[0].value.intervalos[0].inicio).toBe('08:00');
    await page.getByRole('button',{name:'Restaurar padrão da data',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('Expediente padrão restaurado');
    await expect(page.getByLabel('Trabalho 1 inicio')).toHaveValue('09:00');
    expect(state.overrides).toHaveLength(0);
});

test('cancelled chemical request never expands the occupied calendar to midnight',async({page})=>{
    const state=await mockBackend(page,{admin:true,flagged:true,chemical:true});
    Object.assign(state.apps[0],{status:'cancelado_cliente',data:bahiaDate()});
    state.apps.push({...state.apps[0],id:'66666666-6666-4666-8666-666666666666',status:'confirmado',
        servico_nome_reservado:'Reserva real',confirmacao_manual:false,faixa_inicio:'19:00',faixa_fim:'19:45'});
    await login(page);await expect(page).toHaveURL(/\/admin$/);await page.goto('/admin/calendario');
    await expect(page.getByText('Reserva real',{exact:true}).first()).toBeVisible();
    await expect(page.getByText('00:00',{exact:true})).toHaveCount(0);
    await expect(page.getByText('Platinado',{exact:true})).toHaveCount(0);
});
test('metadata cannot redirect a client to admin; logout completes and session is removed',async ({page}) => {
    const state = await mockBackend(page); await login(page);
    await expect(page).toHaveURL(/\/painel$/); await expect(page.getByRole('heading',{name:'Olá, Cliente'})).toBeVisible();
    await page.goto('/admin'); await expect(page).toHaveURL(/\/login$/);
    await page.goto('/painel'); await page.getByRole('button',{name:'Sair',exact:true}).click();
    await expect(page).toHaveURL(/\/$/); expect(state.signedOut).toBe(true);
    await page.goto('/painel'); await expect(page).toHaveURL(/\/login$/);
});
test('registration stores only persistent photo references in signup metadata',async ({page}) => {
    const state = await mockBackend(page); await page.goto('/cadastro');
    for (const [name,value] of Object.entries({nome:'Cliente',sobrenome:'Teste',whatsapp:'71999990000',email:'teste@example.invalid',senha:'LocalTest123!',confirmarSenha:'LocalTest123!'})) await page.locator('input[name='+name+']').fill(value);
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
    await page.locator('input[type=file]').setInputFiles({name:'perfil.png',mimeType:'image/png',buffer:png});
    await expect(page.locator('img[alt="Foto"]')).toBeVisible();
    await page.getByRole('button',{name:'Criar Conta',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('Verifique seu e-mail');
    await expect(page).toHaveURL(/\/cadastro$/);
    const signup = state.mutations.find(m=>m.path.endsWith('/signup')).body;
    expect(signup.data.fotoUrl).toMatch(/\/storage\/v1\/object\/public\/pixico-registration\/pending\/[0-9a-f-]+\.jpg$/);
    expect(signup.data.fotoUrl.startsWith('data:')).toBe(false);
    expect(signup.data.fotoPath).toMatch(/^pending\/[0-9a-f-]+\.jpg$/);
});
test('password recovery sends exact redirect and does not reveal account existence',async ({page}) => {
    const state = await mockBackend(page); await page.goto('/login');
    await page.getByRole('link',{name:'Esqueci minha senha'}).click();
    await page.getByRole('textbox',{name:'E-mail'}).fill('teste@example.invalid');
    await page.getByRole('button',{name:'Enviar link'}).click();
    await expect(page.getByRole('status')).toContainText('Se houver uma conta');
    expect(state.mutations.some(m=>m.path.endsWith('/recover'))).toBe(true);
});
test('booking uses server duration and prevents repeated submit; history reflects cancellation',async ({page}) => {
    const state = await mockBackend(page); await login(page); await expect(page).toHaveURL(/\/painel$/);
    await chooseBooking(page); await page.getByRole('button',{name:'Confirmar Solicitação'}).dblclick();
    await expect(page.getByRole('heading',{name:/Solicitação.*Enviada/})).toBeVisible();
    const posts = state.mutations.filter(m=>m.path.endsWith('/appointments') && m.method==='POST');
    expect(posts).toHaveLength(1); expect(posts[0].body.faixa_fim).toBe('09:45'); expect(posts[0].body.data).toBe(day);
    await page.goto('/painel'); await page.getByRole('button',{name:'Cancelar',exact:true}).click();
    await page.getByRole('button',{name:'Confirmar cancelamento'}).click();
    await expect(page.getByRole('status').filter({hasText:'Agendamento cancelado'})).toBeVisible();
    expect(state.apps[0].status).toBe('cancelado_cliente');
});
test('client changes booking to a free slot before the service date',async ({page}) => {
    const state=await mockBackend(page,{flagged:true});
    await login(page);
    await expect(page).toHaveURL(/\/painel$/);
    await page.getByRole('button',{name:'Remarcar',exact:true}).click();
    const dialog=page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('até o dia anterior',{exact:false})).toBeVisible();
    await dialog.getByRole('button',{name:'09:30 — 10:15'}).click()
    await dialog.getByRole('button',{name:'Solicitar alteração'}).click();
    await expect(dialog).toHaveCount(0);
    const changes=state.mutations.filter(m=>m.path.endsWith('/client_change_appointment'));
    expect(changes).toHaveLength(1);
    expect(changes[0].body).toMatchObject({p_date:day,p_start:'09:30',p_service:serviceId});
    await expect(page.getByText('Pendente',{exact:true}).first()).toBeVisible();
});

test('booking conflict remains on confirmation and offers clear recovery',async ({page}) => {
    await mockBackend(page,{failBooking:true}); await login(page); await expect(page).toHaveURL(/\/painel$/);
    await chooseBooking(page); await page.getByRole('button',{name:'Confirmar Solicitação'}).click();
    await expect(page.getByRole('alert')).toContainText('Escolha outro');
    await expect(page.getByRole('heading',{name:'Confirmação',exact:true})).toBeVisible();
});
test('all admin pages load on mobile without runtime errors or page overflow',async ({page}) => {
    await page.setViewportSize({width:320,height:844});
    const errors = []; page.on('pageerror',e=>errors.push(e.message));
    await mockBackend(page,{admin:true}); await login(page); await expect(page).toHaveURL(/\/admin$/);
    for (const width of [320,390]) {
    await page.setViewportSize({width,height:844});
    for (const path of ['','agendamentos','calendario','servicos','clientes','disponibilidade','financeiro','notificacoes','configuracoes']) {
        await page.goto('/admin'+(path?'/'+path:''));
        await expect(page.locator('h1')).toBeVisible();
        await expect(page.getByRole('status').filter({hasText:'Carregando...'})).toHaveCount(0);
        await expect.poll(async () => page.evaluate(() => ({ width:document.documentElement.scrollWidth, viewport:innerWidth, overflow:[...document.querySelectorAll('*')].filter(el=>el.getBoundingClientRect().right > innerWidth+1).slice(0,8).map(el=>el.tagName+'.'+el.className) })), { message: path }).toMatchObject({ width,viewport:width });
    }
    }
    expect(errors).toEqual([]);
    await page.screenshot({path:'test-results/admin-mobile.png'});
});

test('password recovery link updates password then clears session',async ({page}) => {
    const state = await mockBackend(page);
    await page.goto('/recuperar-acesso#access_token='+state.accessToken+'&refresh_token=mock-recovery&expires_in=3600&token_type=bearer&type=recovery');
    await expect(page.getByRole('heading',{name:'Nova senha',exact:true})).toBeVisible();
    await page.getByLabel('Nova senha', {exact:true}).fill('ChangedLocalTest123!');
    await page.getByLabel('Confirmar senha').fill('ChangedLocalTest123!');
    await page.getByRole('button',{name:'Salvar senha'}).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(state.mutations.some(m=>m.path.endsWith('/user') && m.method==='PUT' && m.body.password==='ChangedLocalTest123!')).toBe(true);
    expect(state.signedOut).toBe(true); expect(state.signOutScope).toBe('global');
});
test('failed service save keeps form open with useful error',async ({page}) => {
    await mockBackend(page,{admin:true,failService:true}); await login(page); await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/servicos'); await page.getByRole('button',{name:'Adicionar Serviço',exact:true}).click();
    const modal = page.getByRole('dialog',{name:'Novo Serviço'});
    await modal.locator('input[type=text]').first().fill('Serviço teste');
    await modal.getByRole('button',{name:'Criar Serviço',exact:true}).click();
    await expect(modal.getByRole('alert')).toContainText('Não foi possível salvar');
    await expect(modal.locator('input[type=text]').first()).toHaveValue('Serviço teste');
});
test('business settings save updates public contact and reports success',async ({page}) => {
    const state = await mockBackend(page,{admin:true}); await login(page); await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/configuracoes');
    await page.getByRole('button',{name:/Localização e contato/}).click();
    await page.getByLabel('WhatsApp (Contato)').fill('5571988887777');
    await page.getByLabel('Endereço Completo').fill('Endereço de homologação');
    await page.getByRole('button',{name:'Salvar Alterações'}).click();
    await expect(page.getByRole('status')).toContainText('Configurações salvas.')
    expect(state.config.whatsappNumero).toBe('5571988887777');
    await page.goto('/');
    await expect(page.locator('footer')).toContainText('Endereço de homologação');
    await expect(page.locator('footer a').filter({hasText:'WhatsApp'})).toHaveAttribute('href',/5571988887777/);
});

test('client and public routes fit a 320px viewport',async ({page}) => {
    await page.setViewportSize({width:320,height:844}); await mockBackend(page); await login(page); await expect(page).toHaveURL(/\/painel$/);
    for (const path of ['/painel','/agendar','/cadastro','/recuperar-acesso','/']) {
        await page.goto(path); await expect(page.getByRole('heading').first()).toBeVisible();
        await expect(page.getByRole('status').filter({hasText:'Carregando...'})).toHaveCount(0);
                await page.screenshot({path:'test-results/client-mobile'+path.replaceAll('/','-')+'.png'});
        await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth),{message:path}).toBeLessThanOrEqual(320);
        if (path === '/') { await expect.poll(()=>page.locator('.hero-title-anim').first().evaluate(el=>Number(getComputedStyle(el).opacity))).toBe(1); await page.screenshot({path:'test-results/home-mobile.png'}); }
    }
});

test('password update survives failed signout and retries only session closure', async ({page}) => {
    const state = await mockBackend(page,{failLogout:true});
    await page.goto('/recuperar-acesso#access_token='+state.accessToken+'&refresh_token=mock-recovery&expires_in=3600&token_type=bearer&type=recovery');
    await page.getByLabel('Nova senha',{exact:true}).fill('ChangedLocalTest123!');
    await page.getByLabel('Confirmar senha').fill('ChangedLocalTest123!');
    await page.getByRole('button',{name:'Salvar senha'}).click();
    await expect(page.getByRole('alert')).toContainText('Sua senha foi alterada');
    state.failLogout = false;
    await page.getByRole('button',{name:'Encerrar sessões e entrar'}).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(state.mutations.filter(m=>m.path.endsWith('/user') && m.method==='PUT')).toHaveLength(1);
    expect(state.signOutScope).toBe('global');
});

test('admin appointments display persisted favorite and blacklist flags',async ({page}) => {
    await mockBackend(page,{admin:true,flagged:true}); await login(page); await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/agendamentos');
    await expect(page.getByRole('img',{name:'Cliente favorito'})).toBeVisible();
    await expect(page.getByRole('img',{name:'Cliente bloqueado'})).toBeVisible();
});


test('mobile menu stays fixed, readable and locks page scroll', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await mockBackend(page);
    await page.goto('/');
    await page.getByRole('button',{name:'Abrir menu'}).click();
    await expect(page.getByRole('button',{name:'Fechar menu'})).toBeVisible();
    const menu = page.getByTestId('mobile-menu');
    for (const label of ['Home','Sobre','Serviços','Galeria','Contato']) {
        await expect(menu.getByRole('link',{name:label,exact:true})).toBeVisible();
    }
    expect(await page.evaluate(()=>document.body.style.overflow)).toBe('hidden');
    await page.waitForTimeout(350);
    expect(await menu.evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(0, 0, 0)');
    expect(Number(await menu.evaluate(el => getComputedStyle(el).opacity))).toBe(1);
    const positions = await menu.locator('a[href^="#"]').evaluateAll(els => els.map(el => el.getBoundingClientRect().top));
    expect(positions).toEqual([...positions].sort((a,b)=>a-b));
    await menu.getByRole('link',{name:'Galeria',exact:true}).click();
    await expect(page.getByRole('button',{name:'Abrir menu'})).toBeVisible();
    expect(await page.evaluate(()=>document.body.style.overflow)).toBe('');
});

test('registration requires a profile photo and carries it into first login', async ({page}) => {
    const state = await mockBackend(page);
    await page.goto('/cadastro');
    await page.locator('input[name=nome]').fill('Cliente');
    await page.locator('input[name=sobrenome]').fill('Foto');
    await page.locator('input[name=whatsapp]').fill('71999999999');
    await page.locator('input[name=email]').fill('teste@example.invalid');
    await page.locator('input[name=senha]').fill('LocalTest123!');
    await page.locator('input[name=confirmarSenha]').fill('LocalTest123!');

    await page.getByRole('button',{name:'Criar Conta'}).click();
    await expect(page.getByText('A foto de perfil é obrigatória para o cadastro.')).toBeVisible();

    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
    await page.locator('input[type=file]').setInputFiles({name:'perfil.png',mimeType:'image/png',buffer:png});
    await expect(page.locator('img[alt="Foto"]')).toBeVisible();
    await expect(page.getByRole('button',{name:'Remover foto'})).toHaveCount(0);
    await page.getByRole('button',{name:'Criar Conta'}).click();
    await expect(page.getByRole('status')).toContainText('Verifique seu e-mail');

    await page.getByRole('status').getByRole('link',{name:'Entrar'}).click();
    await page.locator('input[name=email]').fill('teste@example.invalid');
    await page.locator('input[name=senha]').fill('LocalTest123!');
    await page.getByRole('button',{name:'Entrar',exact:true}).click();
    await expect(page).toHaveURL(/\/painel$/);
    const signup = state.mutations.find(m=>m.path.endsWith('/signup')).body;
    expect(signup.data.fotoUrl).toMatch(/\/storage\/v1\/object\/public\/pixico-registration\/pending\/[0-9a-f-]+\.jpg$/);
    expect(signup.data.fotoPath).toMatch(/^pending\/[0-9a-f-]+\.jpg$/);
    expect(state.mutations.some(m=>m.path.endsWith('/profiles') && m.method==='PATCH')).toBe(false);
});

test('booking and admin catalog show the three practical service groups', async ({page}) => {
    await mockBackend(page);
    await login(page);
    await page.goto('/agendar');
    await expect(page.getByRole('heading',{name:'Serviços avulsos'})).toBeVisible();

    await mockBackend(page,{admin:true});
    await page.goto('/login');
    await page.locator('input[name=email]').fill('teste@example.invalid');
    await page.locator('input[name=senha]').fill('LocalTest123!');
    await page.getByRole('button',{name:'Entrar',exact:true}).click();
    await page.goto('/admin/servicos');
    await expect(page.getByRole('heading',{name:'Serviços avulsos'})).toBeVisible();
});

test('admin approval shows weekday beside the appointment date', async ({page}) => {
    await mockBackend(page,{admin:true,flagged:true});
    await login(page);
    await page.goto('/admin/agendamentos');
    const weekdayRaw = new Intl.DateTimeFormat('pt-BR',{weekday:'long',timeZone:'America/Bahia'}).format(new Date(day+'T12:00:00Z'));
    const weekday = weekdayRaw.charAt(0).toUpperCase()+weekdayRaw.slice(1);
    await page.locator('.booking-line .bookingRow').first().click();
    await expect(page.getByText(weekday,{exact:true}).first()).toBeVisible();
    await page.getByRole('button',{name:'Aprovar',exact:true}).click();
    await expect(page.getByRole('dialog').getByText(weekday,{exact:true})).toBeVisible();
});

test('scroll folds the cover into the portrait and reverses naturally',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await mockBackend(page)
 await page.goto('/')
 const height=()=>page.locator('.aperture').evaluate(e=>e.offsetHeight)
 const original=await height()
 await page.evaluate(()=>scrollTo(0,innerHeight*1.55))
 await expect.poll(height).toBeLessThan(original*.7)
 await expect(page.locator('#sobre')).toHaveAttribute('aria-hidden','false')
 await page.evaluate(()=>scrollTo(0,0))
 await expect.poll(height).toBe(original)
 await expect(page.locator('#sobre')).toHaveAttribute('aria-hidden','true')
})

test('PWA install offer is one-time per browser after the user acts', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await mockBackend(page);
    await page.goto('/');

    await page.evaluate(() => {
        const event = new Event('beforeinstallprompt');
        Object.defineProperty(event, 'prompt', { value: () => Promise.resolve() });
        Object.defineProperty(event, 'userChoice', { value: Promise.resolve({ outcome: 'dismissed' }) });
        window.dispatchEvent(event);
    });

    await expect(page.getByText('Instalar PIXICO',{exact:true})).toBeVisible({timeout:4000});
    await page.getByRole('button',{name:'Instalar',exact:true}).click();
    await expect(page.getByText('Instalar PIXICO',{exact:true})).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => Boolean(localStorage.getItem('pwa-install-dismissed')))).toBe(true);

    await page.reload();
    await page.evaluate(() => {
        const event = new Event('beforeinstallprompt');
        Object.defineProperty(event, 'prompt', { value: () => Promise.resolve() });
        Object.defineProperty(event, 'userChoice', { value: Promise.resolve({ outcome: 'dismissed' }) });
        window.dispatchEvent(event);
    });
    await page.waitForTimeout(2300);
    await expect(page.getByText('Instalar PIXICO',{exact:true})).toHaveCount(0);
});

test('admin rejects with a clear reason without mandatory WhatsApp handoff', async ({ page }) => {
    const state = await mockBackend(page, { admin:true, flagged:true });
    await login(page);
    await page.goto('/admin/agendamentos');
    await page.locator('.booking-line .bookingRow').first().click();
    await page.getByRole('button', { name:'Rejeitar', exact:true }).click();
    await expect(page.getByText(/WhatsApp é opcional/)).toBeVisible();
    await page.getByRole('button', { name:'Confirmar Rejeição' }).click();
    await expect(page.getByRole('alert')).toContainText('Informe um motivo claro');
    expect(state.apps[0].status).toBe('pendente');
    await page.getByPlaceholder('Observação adicional (opcional)').fill('Horário indisponível por manutenção.');
    await page.getByRole('button', { name:'Confirmar Rejeição' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(state.apps[0]).toMatchObject({ status:'rejeitado', motivo_rejeicao:' — Horário indisponível por manutenção.' });
});

test('admin suggests a free slot and waits for the client to accept', async ({ page }) => {
    const state = await mockBackend(page, { admin:true, flagged:true });
    await login(page);
    await page.goto('/admin/agendamentos');
    await page.locator('.booking-line .bookingRow').first().click();
    await page.getByRole('button', { name:'Rejeitar', exact:true }).click();
    await page.getByText('Sugerir novo horário ao cliente').click();
    await expect(page.getByRole('checkbox', { name:/Sugerir novo horário ao cliente/ })).toBeChecked();
    await page.getByRole('button', { name:'Selecionar ' + day.split('-').reverse().join('/') }).click();
    await expect(page.getByRole('button', { name:'Horário 11:00 às 11:45' })).toBeVisible();
    await page.getByRole('button', { name:'Horário 11:00 às 11:45' }).click();
    await page.getByRole('button', { name:'Enviar Proposta' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(state.apps[0].status).toBe('aguardando_cliente');
    expect(state.apps[0].sugestao_data).toBe(day);
    await expect(page.getByText('Aguardando aceite do cliente')).toBeVisible();
    await expect(page.getByRole('button', { name:'Confirmar Remarcação' })).toHaveCount(0);
});

test('admin preview enlarges client avatar, and Escape closes', async ({page}) => {
    await mockBackend(page,{admin:true,flagged:true});
    await login(page);
    await page.goto('/admin/agendamentos');
    await page.getByRole('button',{name:'Ampliar foto de Cliente'}).click();
    await expect(page.getByRole('dialog',{name:/Foto ampliada de Cliente/})).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog',{name:/Foto ampliada de Cliente/})).toHaveCount(0);
});

for (const width of [390,1280]) test('admin date filter uses weekday calendar on '+width+'px', async ({page}) => {
    await page.setViewportSize({width,height:844});
    await mockBackend(page,{admin:true,flagged:true});
    await login(page);
    await page.goto('/admin/agendamentos');
    await page.getByRole('button',{name:'Filtrar por data'}).click();
    for (const label of ['DOM','SEG','TER','QUA','QUI','SEX','SÁB'])
        await expect(page.getByText(label,{exact:true}).first()).toBeVisible();
    await page.getByRole('button',{name:'Selecionar '+day.split('-').reverse().join('/')}).click();
    await expect(page.getByText('1 resultado(s)')).toBeVisible();
    await page.getByRole('button',{name:'Filtrar por data'}).click();
    await page.getByRole('button',{name:'Limpar data'}).click();
    await expect(page.getByText('1 resultado(s)')).toBeVisible();
});

test('barber suggests an available slot on mobile without a native date input', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    await mockBackend(page,{admin:true,flagged:true});
    await login(page);
    await page.goto('/admin/agendamentos');
    await page.locator('.booking-line .bookingRow').first().click();
    await page.getByRole('button',{name:'Rejeitar',exact:true}).click();
    await page.getByText('Sugerir novo horário ao cliente').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button',{name:'Selecionar '+day.split('-').reverse().join('/')}).click();
    await dialog.getByRole('button',{name:'Horário 11:00 às 11:45'}).click();
    await expect(dialog.getByRole('button',{name:'Enviar Proposta'})).toBeEnabled();
    await dialog.screenshot({path:'test-results/admin-suggestion-mobile.png'});
});

test('favorite client receives fourteen-day booking horizon', async ({page}) => {
    await mockBackend(page,{favorite:true});
    await login(page);
    await expect(page).toHaveURL(/\/painel$/);
    await page.goto('/agendar');
    await page.getByRole('button',{name:/Corte de teste/}).click();
   const last=new Date(bahiaDate()+'T12:00:00');last.setDate(last.getDate()+14)
   await expect(page.getByText('Agenda aberta até '+bahiaDate(last).split('-').reverse().join('/'))).toBeVisible()
   const next=page.getByRole('button',{name:'Próximos dias'})
   await expect(next).toBeEnabled()
   for(let i=0;i<2;i++)await next.click()
   await expect(next).toBeDisabled()
   await expect(page.locator('.date').last()).toHaveAttribute('data-date',bahiaDate(last))
});

test('favorite developer keeps unrestricted booking horizon', async ({page}) => {
    await mockBackend(page,{favorite:true,developer:true});
    await login(page);
    await expect(page).toHaveURL(/\/painel$/);
    await page.goto('/agendar');
    await page.getByRole('button',{name:/Corte de teste/}).click();
   const last=new Date(bahiaDate()+'T12:00:00');last.setDate(last.getDate()+59)
   await expect(page.getByText('Agenda aberta até '+bahiaDate(last).split('-').reverse().join('/'))).toBeVisible()
   const next=page.getByRole('button',{name:'Próximos dias'})
   await expect(next).toBeEnabled()
   for(let i=0;i<11;i++)await next.click()
   await expect(next).toBeDisabled()
   await expect(page.locator('.date').last()).toHaveAttribute('data-date',bahiaDate(last))
});

test('favorite client is first and visibly highlighted in admin list', async ({page}) => {
    await mockBackend(page,{admin:true,priorityList:true});
    await login(page);
    await page.goto('/admin/clientes');
    const cards = page.locator('[data-favorite]');
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toHaveAttribute('data-favorite', 'true');
    await expect(cards.first()).toContainText('Favorito · Prioridade');
    await expect(cards.last()).toHaveAttribute('data-favorite', 'false');
});


test('favorite pending request leads list only until approved; old favorite bookings keep chronological order', async ({page}) => {
    await mockBackend(page, {admin:true});
    const favoriteId='77777777-7777-4777-8777-777777777777';
    const regularId='88888888-8888-4888-8888-888888888888';
    const favorite={id:favoriteId,nome:'VIP',sobrenome:'Teste',role:'client',favorito:true,criado_em:'2026-10-01T00:00:00Z',tags:[],blacklist:false};
    const regular={...favorite,id:regularId,nome:'Comum',favorito:false};
    const create=(id,owner,name,status,created) => ({
        id,cliente_id:owner.id,servico_id:serviceId,data:day,
        faixa_inicio:'09:00',faixa_fim:'09:45',status,
        servico_nome_reservado:name,preco_reservado:60,
        criado_em:created,atualizado_em:created,
        profiles:owner,services:{id:serviceId,nome:'Corte',preco:60,duracao:45}
    });
    // Newest first, mirroring Supabase's default descending criado_em order.
    const appointments=[
        create('a0000000-0000-4000-8000-000000000001',regular,'Comum mais recente','pendente','2026-10-30T12:05:00Z'),
        create('a0000000-0000-4000-8000-000000000002',favorite,'VIP já aprovado','confirmado','2026-10-30T12:04:00Z'),
        create('a0000000-0000-4000-8000-000000000003',favorite,'VIP aguardando','pendente','2026-10-30T12:03:00Z'),
        create('a0000000-0000-4000-8000-000000000004',favorite,'VIP histórico','concluido','2026-10-10T12:00:00Z'),
    ];
    await page.route('**/rpc/get_admin_clients*', route=>route.fulfill({
        status:200,contentType:'application/json',body:JSON.stringify(Number(new URL(route.request().url()).searchParams.get('offset')||0)>0 ? [] : [favorite,regular]),
    }));
    await page.route('**/rpc/get_admin_appointments*',route=>route.fulfill({
        status:200,contentType:'application/json',body:JSON.stringify(Number(new URL(route.request().url()).searchParams.get('offset')||0)>0 ? [] : appointments),
    }));
    await page.route('**/rest/v1/appointments*',async route=>{
        if(route.request().method()!=='PATCH') return route.fallback();
        const query=new URL(route.request().url()).searchParams.get('id')||'';
        const appointment=appointments.find(a=>query===('eq.'+a.id));
        if(!appointment) return route.fulfill({status:404,contentType:'application/json',body:JSON.stringify({message:'Not found'})});
        Object.assign(appointment,route.request().postDataJSON());
        return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:appointment.id})});
    });
    await login(page);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/agendamentos');
    const rows=page.locator('.booking-line');
    await expect(rows).toHaveCount(4);
    await expect(rows.first()).toContainText('VIP aguardando');
    await expect(rows.first()).toHaveAttribute('data-priority','true');
    await expect(rows.nth(1)).toContainText('Comum mais recente');
    await expect(rows.nth(2)).toContainText('VIP já aprovado');
    await expect(rows.nth(2)).toHaveAttribute('data-priority','false');
    await expect(rows.last()).toContainText('VIP histórico');

    await page.locator('.booking-line .bookingRow').first().click();
    await rows.first().getByRole('button',{name:'Aprovar',exact:true}).click();
    await page.getByRole('button',{name:'Confirmar Aprovação'}).click();
    await expect(rows.first()).toContainText('Comum mais recente');
    await expect(rows.nth(1)).toContainText('VIP já aprovado');
    await expect(rows.nth(2)).toContainText('VIP aguardando');
    await expect(rows.nth(2)).toHaveAttribute('data-priority','false');
    await expect(rows.last()).toContainText('VIP histórico');
});

test('seven-day archive changes only what the barber sees',async({page})=>{
 const state=await mockBackend(page,{admin:true,flagged:true})
 const base=state.apps[0]
 const date=offset=>new Date(Date.parse(bahiaDate()+'T12:00:00Z')-86400000*offset).toISOString().slice(0,10)
 state.apps.push({...base,data:date(8),id:'old',servico_nome_reservado:'Antigo'}, {...base,data:date(7),id:'recent',servico_nome_reservado:'Recente'})
 await login(page);await page.waitForURL('**/admin')
 await page.goto('/admin/agendamentos')
 await expect(page.locator('.booking-line')).toHaveCount(1)
 await page.getByRole('button',{name:'Últimos 7 dias',exact:true}).click()
 await expect(page.locator('.booking-list')).toContainText('Recente')
 await page.getByRole('button',{name:'Arquivo',exact:true}).click()
 await expect(page.locator('.booking-list')).toContainText('Antigo')
 await page.getByRole('button',{name:'Todos',exact:true}).click()
 await expect(page.locator('.booking-line')).toHaveCount(3)
 expect(state.mutations.filter(m=>m.path.endsWith('/appointments'))).toHaveLength(0)
})
test('future month supports a single inclusive close and reopen, then a single slot on touch',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 const state=await mockBackend(page,{admin:true})
 await login(page);await page.waitForURL('**/admin')
 await page.goto('/admin/disponibilidade')
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 await click('Período')
 await click('Mês seguinte')
 for(const mode of ['fechamento','abertura']){
  await click('1');await click('10')
  await click(mode==='fechamento'?'Fechar período':'Abrir período')
  await click('Confirmar '+mode)
  await expect(page.getByRole('status').filter({hasText:/Período (fechado|aberto)/})).toBeVisible()
  await expect.poll(()=>state.overrides.length).toBe(10)
  expect(state.overrides.every(row=>row.value.disponivel===(mode==='abertura'))).toBe(true)
 }
 expect(state.mutations.filter(m=>m.path.endsWith('/day_overrides'))).toHaveLength(2)
 await click('Um dia');await click('1')
 await click('Fechar 09:00 até 09:15')
 await click('Abrir 09:00 até 09:15')
 await expect(page.getByRole('button',{name:'Fechar 09:00 até 09:15'})).toBeVisible()
})
test('home booking preserves intent through login and opens the live catalog',async({page})=>{
 await mockBackend(page)
 await page.goto('/')
 await page.locator('.hero .cta').click()
 await page.locator('input[name=email]').fill('teste@example.invalid')
 await page.locator('input[name=senha]').fill('LocalTest123!')
 await page.getByRole('button',{name:'Entrar',exact:true}).click()
 await expect(page).toHaveURL(/\/agendar$/)
 await expect(page.getByRole('button',{name:/Corte de teste/})).toBeVisible()
})


test('selected service survives login and opens the date picker',async({page})=>{
 await mockBackend(page)
 await page.goto('/')
 await page.locator('.menuRows .service').first().click()
 await page.locator('input[name=email]').fill('teste@example.invalid')
 await page.locator('input[name=senha]').fill('LocalTest123!')
 await page.getByRole('button',{name:'Entrar',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Dia e horário'})).toBeVisible()
 await expect(page.getByText(/Agenda aberta até/)).toBeVisible()
})
test('barber can dismiss cancellation without changing an appointment',async({page})=>{
 const state=await mockBackend(page,{admin:true,flagged:true})
 await login(page)
 await page.waitForURL('**/admin')
 await page.goto('/admin/agendamentos')
    await page.locator('.booking-line .bookingRow').first().click();
 await page.getByRole('button',{name:'Cancelar agendamento'}).click()
 await page.getByRole('dialog').getByRole('button',{name:'Voltar'}).click()
 await expect(page.getByRole('dialog')).toHaveCount(0)
 expect(state.mutations.filter(m=>m.path.endsWith('/appointments'))).toHaveLength(0)
})

test.describe('mobile calendar gestures',()=>{
    test.use({viewport:{width:393,height:851},hasTouch:true,isMobile:true})
    test('the first tap after a horizontal swipe selects the entire period without writing', async({page})=>{
        const state=await mockBackend(page,{admin:true})
        await login(page)
        await page.waitForURL('**/admin')
        await page.goto('/admin/disponibilidade')
        await page.getByRole('button',{name:'Ver mês'}).click()
        const grid=page.locator('.month-map')
        await grid.scrollIntoViewIfNeeded()
        const first=()=>grid.locator('[data-date]').first().getAttribute('data-date')
        const start=await first()
        const box=await grid.boundingBox()
        const cdp=await page.context().newCDPSession(page)
        const touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:box.y+box.height/2}]})
        await touch('touchStart',box.x+box.width-25)
        for(let i=1;i<=8;i++)await touch('touchMove',box.x+box.width-25-i*27)
        await touch('touchEnd')
        await expect.poll(first).not.toBe(start)
        const tap=name=>page.getByRole('button',{name,exact:true}).tap()
        await tap('Período')
        await expect(page.getByRole('button',{name:'Período',exact:true})).toHaveAttribute('aria-pressed','true')
        await tap('1')
        await tap('10')
        await expect(grid.locator('[aria-pressed=true]')).toHaveCount(10)
        await tap('Fechar período')
        await expect(page.getByRole('button',{name:'Confirmar fechamento'})).toBeVisible()
        expect(state.mutations.filter(m=>m.path.endsWith('/day_overrides'))).toHaveLength(0)
    })
})

test('the date rail and slot buttons use only the open dates and times for this service',async({page})=>{
 const state=await mockBackend(page)
 const next=new Date(tomorrow)
 next.setDate(next.getDate()+1)
 const later=bahiaDate(next)
 const requests=[]
 await page.route('**/rpc/get_month_availability*',route=>{
 const {p_service,p_mode,p_month}=route.request().postDataJSON()
 requests.push([p_service,p_mode])
 return route.fulfill({json:[{day:bahiaDate(),available:false},{day,available:true},{day:later,available:true}].filter(d=>d.day.startsWith(p_month.slice(0,7)))})
 })
 await page.route('**/rpc/get_available_slots*',async route=>{
 const {p_date,p_service}=route.request().postDataJSON()
 requests.push([p_service,'booking'])
 const first=p_date===day
 if(first)await new Promise(resolve=>setTimeout(resolve,450))
 return route.fulfill({json:[{inicio:first?'10:00':'11:00',fim:first?'10:45':'11:45',disponivel:true},{inicio:'18:00',fim:'18:45',disponivel:false}]})
 })
 await login(page);await page.waitForURL('**/painel')
 await page.getByRole('link',{name:'Novo horário'}).click()
 const dialog=page.getByRole('dialog')
 await dialog.getByRole('button',{name:/Corte de teste/}).click()
 await expect(dialog.locator('.date')).toHaveCount(2)
 await expect(dialog.locator('.date').first()).toHaveAttribute('data-date',day)
 await dialog.locator('.date').last().click()
 await expect(dialog.getByRole('button',{name:'11:00 — 11:45'})).toBeVisible()
 await page.waitForTimeout(550)
 await expect(dialog.locator('.slot-buttons button')).toHaveCount(1)
 await expect(dialog.locator('.slot-buttons')).toHaveText('11:00')
 expect(requests.every(([id,mode])=>id===serviceId&&mode==='booking')).toBe(true)
 await page.keyboard.press('Escape')
 await expect(page).toHaveURL(/\/painel$/)
 expect(state.apps).toHaveLength(0)
})

test('admin can block all free tiles without touching the reserved ones',async({page})=>{
 const state=await mockBackend(page,{admin:true,flagged:true})
 await login(page);await page.waitForURL('**/admin')
 await page.goto('/admin/disponibilidade')
 await page.locator('.date[data-date="'+day+'"]').click()
 await expect(page.locator('[data-kind=reserved]')).toHaveCount(3)
 await expect(page.locator('[data-kind=reserved]').first()).toBeDisabled()
 await page.getByRole('button',{name:'Bloquear horários livres'}).click()
 await page.getByRole('button',{name:/Bloquear \d+ de/}).click()
 await expect(page.getByText('Horários livres bloqueados.')).toBeVisible()
 expect(state.overrides[0].value.bloqueios.every(s=>s.inicio>='09:45')).toBe(true)
 await expect(page.getByRole('button',{name:'Abrir 09:45 até 10:00'})).toBeVisible()
 expect(state.mutations.some(m=>m.path.endsWith('/appointments'))).toBe(false)
})

test('login fits with autofill, keyboard and large or narrow windows',async({page})=>{
 await mockBackend(page)
 await page.goto('/login')
 await page.getByLabel('E-mail').fill('cliente.login@example.invalid')
 await page.locator('#senha').fill('Exemplo1234')
 for(const [width,height] of [[1920,945],[1280,650],[390,844],[320,568],[375,360]]){
 await page.setViewportSize({width,height})
 const button=page.getByRole('button',{name:'Entrar',exact:true})
 await button.scrollIntoViewIfNeeded()
 await expect(button).toBeInViewport()
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 for(const id of ['email','senha']){
 const input=page.locator('#'+id)
 await input.scrollIntoViewIfNeeded()
 await expect(input).toBeInViewport()
 expect(await input.evaluate(el=>el.clientHeight>=44 && el.clientWidth>=230)).toBe(true)
 }
 }
})
