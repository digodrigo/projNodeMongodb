import { useState } from 'react'
import "../styles/auth.scss"
import {Link, useNavigate} from 'react-router-dom';

function Login (){

    // Estados dos campos controlados: cada digitação atualiza o valor usado no envio.
    const [login, setLogin] = useState('');
    const [senha, setSenha] = useState('');
    const navigate = useNavigate();

    // Intercepta o envio do formulário e envia as credenciais como JSON para a API.
    async function Logar(e) {
        e.preventDefault()
        try {
            const tryLogin = await fetch('http://localhost:3000/Login', {
                method:"POST",
                headers: {
                    'Content-Type':'application/json'
                },
                body: JSON.stringify({email: login, senha})
            });
            const result = await tryLogin.json();           
            if(tryLogin.ok) {
                // Guarda o token recebido para enviá-lo nas próximas requisições autenticadas.
                localStorage.setItem('token', result.token);
                alert(result.mensagem);
                navigate('/dashboard');
            }
        } catch (error) {
            console.log(error);
        }
    }

    // Domínios usados apenas para sugestões de preenchimento; não restringem os e-mails aceitos.
    const provedores = ['gmail.com', 'hotmail.com', 'yahoo.com', 'outlook.com', 'icloud.com'];

    // Separa nome e domínio e procura uma opção que comece com o domínio digitado.
    const obterSugestao = () => {
        if (!login || !login.includes('@')) return "";

        const [user, dominio] = login.split('@');

        // Se o usuário ainda não começou a digitar o domínio (ex: "nome@"), sugere o primeiro da lista
        if (!dominio) {
            return `${user}@${provedores[0]}`;
        }

        // Procura um provedor que comece com o que o usuário já digitou após o @
        const provedorEncontrado = provedores.find(prov => 
            prov.toLowerCase().startsWith(dominio.toLowerCase())
        );

        if (provedorEncontrado) {
            return `${user}@${provedorEncontrado}`;
        }

        return "";
    };

    const sugestao = obterSugestao();

    // Aceita a sugestão só quando ela difere do campo; o próximo Tab avança normalmente.
    // Shift + Tab permanece livre para voltar ao campo anterior.
    const tratarKeyDown = (e) => {
        if(e.key === 'Tab' && !e.shiftKey && sugestao && sugestao !== login) {
            e.preventDefault();
            setLogin(sugestao);
        }
    }

    return (
        <>
            <div className="form-wrapper">
                <form onSubmit={Logar}>
                    <p className="tituloLogin">Login</p>
                    <div className="divInput">
                        <input 
                            type="text" 
                            name="emailDisabled" 
                            id="emailDisabled" 
                            value={sugestao} 
                            readOnly
                            tabIndex={-1}
                            aria-hidden="true"
                        />
                        <input 
                            type="text" 
                            name="email" 
                            id="emailDefault" 
                            placeholder="E-mail" 
                            value={login} 
                            onChange={(e) => setLogin(e.target.value)} 
                            onKeyDown={tratarKeyDown} 
                            required
                        />                          
                    </div>
                    <div className="divInput">
                        <input type="password" name="senha" id="senha" placeholder="Senha" onChange={(e)=> setSenha(e.target.value)} required/>
                    </div>
                    <button type="submit">Logar</button>
                    <p>Não tem uma conta? <Link to="/cadastrar">crie sua conta aqui</Link></p>
                </form>            
            </div>
        </>
    ) 
}

export default Login
