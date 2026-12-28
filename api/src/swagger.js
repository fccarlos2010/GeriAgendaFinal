
const swaggerUi = require("swagger-ui-express");

const swaggerDocument = {
    openapi: "3.0.0",

    info: {
        title: "GeriAgenda API",
        version: "1.0.0",
        description:
            "Documentação da API do sistema GeriAgenda, desenvolvido para gerenciamento de pacientes e agendamentos de consultas geriátricas."
    },

    servers: [
        {
            url: "https://geriagendafinal.onrender.com",
            description: "Servidor de produção"
        },
        {
            url: "http://localhost:3000",
            description: "Servidor local"
        }
    ],

    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description: "Informe o token JWT obtido no login."
            }
        },

        schemas: {
            Paciente: {
                type: "object",
                properties: {
                    nome: { type: "string", example: "Maria da Silva" },
                    email: { type: "string", example: "maria@email.com" },
                    senha: { type: "string", example: "123456" }
                }
            },

            Agendamento: {
                type: "object",
                properties: {
                    pacienteId: { type: "integer", example: 1 },
                    data: { type: "string", example: "2027-01-15" },
                    horario: { type: "string", example: "07:30" }
                }
            }
        }
    },

    paths: {
        "/": {
            get: {
                summary: "Verificar funcionamento da API",
                responses: {
                    "200": {
                        description: "API funcionando"
                    }
                }
            }
        },

        "/api/pacientes": {
            get: {
                summary: "Listar pacientes",
                responses: {
                    "200": {
                        description: "Lista de pacientes"
                    }
                }
            },

            post: {
                summary: "Cadastrar paciente",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/Paciente"
                            }
                        }
                    }
                },
                responses: {
                    "201": { description: "Paciente cadastrado" },
                    "400": { description: "Dados inválidos" }
                }
            }
        },

        "/api/auth/login": {
            post: {
                summary: "Realizar login e obter token JWT",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    email: { type: "string", example: "maria@email.com" },
                                    senha: { type: "string", example: "123456" }
                                },
                                required: ["email", "senha"]
                            }
                        }
                    }
                },
                responses: {
                    "200": { description: "Login realizado com sucesso" },
                    "401": { description: "Credenciais inválidas" }
                }
            }
        },

        "/api/datas": {
            get: {
                summary: "Consultar datas disponíveis",
                responses: {
                    "200": { description: "Datas disponíveis" }
                }
            }
        },

        "/api/agendamentos": {
            get: {
                summary: "Consultar agendamentos",
                security: [{ bearerAuth: [] }],
                responses: {
                    "200": { description: "Lista de agendamentos" },
                    "401": { description: "Token não informado" },
                    "403": { description: "Token inválido ou expirado" }
                }
            },

            post: {
                summary: "Criar agendamento",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/Agendamento"
                            }
                        }
                    }
                },
                responses: {
                    "201": { description: "Agendamento realizado" },
                    "401": { description: "Token não informado" },
                    "409": { description: "Conflito de agendamento" }
                }
            }
        },

        "/api/relatorios": {
            get: {
                summary: "Consultar relatórios",
                security: [{ bearerAuth: [] }],
                responses: {
                    "200": { description: "Relatórios consultados" },
                    "401": { description: "Token não informado" },
                    "403": { description: "Token inválido ou expirado" }
                }
            }
        }
    }
};

module.exports = {
    swaggerUi,
    swaggerDocument
};
