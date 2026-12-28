
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { swaggerUi, swaggerDocument } = require("./swagger");

const app = express();

app.use(cors());
app.use(express.json());
// Documentação Swagger
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// ======================================
// MIDDLEWARE DE AUTENTICAÇÃO JWT
// ======================================

function autenticarToken(req, res, next) {
    const authHeader = req.headers["authorization"];

    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            erro: "Token de acesso não informado."
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (erro, usuario) => {
        if (erro) {
            return res.status(403).json({
                erro: "Token inválido ou expirado."
            });
        }

        req.usuario = usuario;
        next();
    });
}

// ======================================
// DADOS TEMPORÁRIOS DO SISTEMA
// ======================================

// Pacientes cadastrados
let pacientes = [
    {
        id: 1,
        nome: "Maria Silva",
        cpf: "000.000.000-00",
        telefone: "(86) 99999-0000",
        email: "maria@email.com",
        senha: null
    },
    {
        id: 2,
        nome: "João Santos",
        cpf: "111.111.111-11",
        telefone: "(86) 98888-1111",
        email: "joao@email.com",
        senha: null
    },
    {
        id: 3,
        nome: "Ana Oliveira",
        cpf: "222.222.222-22",
        telefone: "(86) 97777-2222",
        email: "ana@email.com",
        senha: null
    }
];

// Agendamentos existentes
let agendamentos = [
    {
        id: 1,
        paciente: "Maria Silva",
        data: "15/09/2026",
        horario: "07:30",
        status: "confirmado",
        protocolo: "GERI-123086"
    }
];

// Datas de atendimento
const datasAtendimento = [
    "15/09/2026",
    "29/09/2026",
    "13/10/2026",
    "27/10/2026"
];

// Limite de consultas por data
const LIMITE_CONSULTAS = 20;

// ======================================
// ROTA PRINCIPAL
// ======================================

app.get("/", (req, res) => {
    res.json({
        sistema: "GeriAgenda",
        mensagem: "API do GeriAgenda funcionando!",
        versao: "1.0.0"
    });
});

// ======================================
// CONSULTAR PACIENTES
// ======================================

app.get("/api/pacientes", (req, res) => {
    const lista = pacientes.map(({ senha, ...paciente }) => paciente);

    res.json(lista);
});

// ======================================
// CADASTRAR PACIENTE
// ======================================

app.post("/api/pacientes", async (req, res) => {
    try {
        const { nome, cpf, telefone, email, senha } = req.body;

        if (
            typeof nome !== "string" || !nome.trim() ||
            typeof cpf !== "string" || !cpf.trim() ||
            typeof telefone !== "string" || !telefone.trim() ||
            typeof email !== "string" || !email.trim() ||
            typeof senha !== "string" || !senha
        ) {
            return res.status(400).json({
                erro: "Todos os campos são obrigatórios."
            });
        }

        if (senha.length < 6) {
            return res.status(400).json({
                erro: "A senha deve ter pelo menos 6 caracteres."
            });
        }

        const emailExiste = pacientes.some(
            paciente =>
                paciente.email.toLowerCase() === email.trim().toLowerCase()
        );

        const cpfExiste = pacientes.some(
            paciente => paciente.cpf === cpf.trim()
        );

        if (emailExiste || cpfExiste) {
            return res.status(409).json({
                erro: "E-mail ou CPF já cadastrado."
            });
        }

        const senhaCriptografada = await bcrypt.hash(senha, 10);

        const novoPaciente = {
            id: Date.now(),
            nome: nome.trim(),
            cpf: cpf.trim(),
            telefone: telefone.trim(),
            email: email.trim().toLowerCase(),
            senha: senhaCriptografada
        };

        pacientes.push(novoPaciente);

        const { senha: senhaOculta, ...dadosPaciente } = novoPaciente;

// Gerar token JWT após o cadastro
const token = jwt.sign(
    {
        id: novoPaciente.id,
        email: novoPaciente.email
    },
    process.env.JWT_SECRET,
    {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d"
    }
);

res.status(201).json({
    mensagem: "Paciente cadastrado com sucesso!",
    token: token,
    paciente: dadosPaciente
});

    } catch (erro) {
        res.status(500).json({
            erro: "Erro ao cadastrar paciente."
        });
    }
});

// ======================================
// LOGIN DO PACIENTE
// ======================================

app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, senha } = req.body;

        if (
            typeof email !== "string" || !email.trim() ||
            typeof senha !== "string" || !senha
        ) {
            return res.status(400).json({
                erro: "Informe o e-mail e a senha."
            });
        }

        const paciente = pacientes.find(
            p => p.email.toLowerCase() === email.trim().toLowerCase()
        );

        if (!paciente || !paciente.senha) {
            return res.status(401).json({
                erro: "E-mail ou senha inválidos."
            });
        }

        const senhaCorreta = await bcrypt.compare(
            senha,
            paciente.senha
        );

        if (!senhaCorreta) {
            return res.status(401).json({
                erro: "E-mail ou senha inválidos."
            });
        }

        const { senha: senhaOculta, ...dadosPaciente } = paciente;

// Gerar token de autenticação
const token = jwt.sign(
    {
        id: paciente.id,
        email: paciente.email
    },
    process.env.JWT_SECRET,
    {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d"
    }
);

res.json({
    mensagem: "Login realizado com sucesso!",
    token: token,
    paciente: dadosPaciente
});

    } catch (erro) {
        res.status(500).json({
            erro: "Erro ao realizar login."
        });
    }
});

// ======================================
// CONSULTAR DATAS DISPONÍVEIS
// ======================================

app.get("/api/datas", (req, res) => {
    const datas = datasAtendimento.map((data, indice) => {
        const consultasConfirmadas = agendamentos.filter(
            agendamento =>
                agendamento.data === data &&
                agendamento.status === "confirmado"
        ).length;

        return {
            id: indice + 1,
            data,
            vagas: Math.max(0, LIMITE_CONSULTAS - consultasConfirmadas)
        };
    });

    res.json(datas);
});

// ======================================
// CONSULTAR AGENDAMENTOS
// ======================================

app.get("/api/agendamentos", autenticarToken, (req, res) => {
    res.json(agendamentos);
});

// ======================================
// CRIAR AGENDAMENTO
// ======================================

app.post("/api/agendamentos", autenticarToken, (req, res) => {
    const { paciente, data, horario } = req.body;

    // Validar campos obrigatórios
    if (
        typeof paciente !== "string" || !paciente.trim() ||
        typeof data !== "string" || !data.trim() ||
        typeof horario !== "string" || !horario.trim()
    ) {
        return res.status(400).json({
            erro: "Paciente, data e horário são obrigatórios."
        });
    }

    const pacienteNome = paciente.trim();
    const dataConsulta = data.trim();
    const horarioConsulta = horario.trim();

    // Validar data disponível
    if (!datasAtendimento.includes(dataConsulta)) {
        return res.status(400).json({
            erro: "Data de atendimento não disponível."
        });
    }

    // Validar formato do horário
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(horarioConsulta)) {
        return res.status(400).json({
            erro: "Informe um horário válido."
        });
    }

    // Verificar se o horário já está ocupado
    const horarioOcupado = agendamentos.some(
        agendamento =>
            agendamento.data === dataConsulta &&
            agendamento.horario === horarioConsulta &&
            agendamento.status === "confirmado"
    );

    if (horarioOcupado) {
        return res.status(409).json({
            erro: "Este horário já está ocupado."
        });
    }

    // Verificar limite de 20 consultas
    const consultasConfirmadas = agendamentos.filter(
        agendamento =>
            agendamento.data === dataConsulta &&
            agendamento.status === "confirmado"
    ).length;

    if (consultasConfirmadas >= LIMITE_CONSULTAS) {
        return res.status(409).json({
            erro: "Não existem vagas disponíveis nesta data."
        });
    }

    // Criar novo agendamento
    const novoAgendamento = {
        id: Date.now(),
        paciente: pacienteNome,
        data: dataConsulta,
        horario: horarioConsulta,
        status: "confirmado",
        protocolo: `GERI-${Date.now()}`
    };

    agendamentos.push(novoAgendamento);

    res.status(201).json({
        mensagem: "Agendamento realizado com sucesso!",
        agendamento: novoAgendamento
    });
});

// ======================================
// CONSULTAR RELATÓRIOS
// ======================================

app.get("/api/relatorios", autenticarToken, (req, res) => {
    const totalConsultas = agendamentos.length;

    const confirmadas = agendamentos.filter(
        agendamento => agendamento.status === "confirmado"
    ).length;

    const canceladas = agendamentos.filter(
        agendamento => agendamento.status === "cancelado"
    ).length;

    const totalVagas = datasAtendimento.length * LIMITE_CONSULTAS;

    const vagasDisponiveis = Math.max(
        0,
        totalVagas - confirmadas
    );

    res.json({
        totalConsultas,
        confirmadas,
        canceladas,
        vagasDisponiveis
    });
});

// ======================================
// INICIALIZAÇÃO DO SERVIDOR
// ======================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`API GeriAgenda funcionando na porta ${PORT}`);
});
