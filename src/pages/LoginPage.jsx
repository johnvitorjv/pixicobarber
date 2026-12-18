import { useLayoutEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/auth';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';

export default function LoginPage() {
    const navigate = useNavigate();
    useLayoutEffect(()=>{ window.scrollTo({top:0,behavior:'instant'}) },[])
    const { login } = useAuth();
    const location = useLocation();
    const [form, setForm] = useState({ email: '', senha: '' });
    const [showSenha, setShowSenha] = useState(false);
    const [erro, setErro] = useState('');
    const [loading, setLoading] = useState(false);

    function handleChange(e) {
        setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
        setErro('');
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (loading) return;
        setLoading(true);

        if (!form.email || !form.senha) {
            setErro('Preencha todos os campos.');
            setLoading(false);
            return;
        }

        try {
            const result = await login(form.email, form.senha);
            if (result.success) {
                const role = result.user?.role;
                navigate(role === 'admin' ? '/admin' : location.state?.booking ? '/agendar' : '/painel', {state:{service:location.state?.service}});
            } else {
                setErro(result.error);
            }
        } catch {
            setErro('Erro inesperado. Tente novamente.');
        }
        setLoading(false);
    }

    return (
        <div className="account-screen min-h-screen bg-background-dark flex items-center justify-center px-4">
            <div className="w-full max-w-md">
                {/* Back */}
                <Link to="/" className="inline-flex items-center gap-2 text-zinc-500 hover:text-primary transition-colors mb-8 text-sm font-modern">
                    <ArrowLeft size={16} />
                    Voltar ao site
                </Link>

                {/* Card */}
                <div className="bg-zinc-900/80 border border-white/10 p-8 md:p-10">
                    {/* Header */}
                    <div className="mb-10 text-center">
                        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-primary/20 shadow-[0_0_30px_rgba(242,185,13,0.15)]">
                            <span className="font-display font-bold text-2xl text-primary perspective-text tracking-tighter">PX</span>
                        </div>
                        <h1 className="font-display font-bold text-3xl uppercase tracking-tighter mb-2 perspective-text">Entrar</h1>
                        <p className="text-zinc-500 font-modern text-[11px] uppercase tracking-widest mt-2 block">Acesse sua conta para gerenciar seus agendamentos.</p>
                    </div>

                    {location.state?.message && <p role="status" className="text-green-400 mb-6">{location.state.message}</p>}
                    {/* Error */}
                    {erro && (
                        <div className="mb-6 p-4 bg-red-500/5 border-l-2 border-red-500 text-red-400 text-sm font-modern">
                            {erro}
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="text-[9px] font-bold uppercase tracking-[0.5em] text-zinc-500 mb-2 block">E-mail</label>
                            <input
                                type="email"
                                name="email" required autoComplete="email"
                                value={form.email}
                                onChange={handleChange}
                                className="w-full bg-transparent border-b border-white/20 px-0 py-3 text-white font-modern focus:border-primary focus:outline-none transition-colors placeholder:text-zinc-700"
                                placeholder="seu@email.com"
                            />
                        </div>

                        <div>
                            <label className="text-[9px] font-bold uppercase tracking-[0.5em] text-zinc-500 mb-2 block">Senha</label>
                            <div className="relative">
                                <input
                                    type={showSenha ? 'text' : 'password'}
                                    name="senha" required autoComplete="current-password"
                                    value={form.senha}
                                    onChange={handleChange}
                                    className="w-full bg-transparent border-b border-white/20 px-0 py-3 text-white font-modern focus:border-primary focus:outline-none transition-colors pr-12 placeholder:text-zinc-700"
                                    placeholder="••••••••"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowSenha(!showSenha)}
                                    className="absolute right-0 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-primary transition-colors"
                                >
                                    {showSenha ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <Link to="/recuperar-acesso" className="text-xs text-zinc-500 hover:text-primary transition-colors font-modern">
                                Esqueci minha senha
                            </Link>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full group relative overflow-hidden bg-primary text-black py-4 font-display font-bold uppercase tracking-[0.5em] text-xs hover:scale-[1.02] transition-transform disabled:opacity-50"
                        >
                            <span className="relative z-10 group-hover:text-white transition-colors duration-500">
                                {loading ? 'Entrando...' : 'Entrar'}
                            </span>
                            <div className="absolute inset-0 bg-black translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                        </button>
                    </form>

                    {/* Register Link */}
                    <div className="mt-8 pt-6 border-t border-white/5 text-center">
                        <p className="text-sm text-zinc-500 font-modern">
                            Não tem conta?{' '}
                            <Link to="/cadastro" className="text-primary hover:underline">
                                Cadastre-se
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
