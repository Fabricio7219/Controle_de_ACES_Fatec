# FatecWeek - Sistema de Controle de Acesso e Votação

Sistema web completo para a Semana de Tecnologia da Fatec, com controle de presença antifraude por reconhecimento facial, vínculo de dispositivo e votação segura de projetos.

---

## Funcionalidades

### Aluno
- **Cadastro** com RA e e-mail institucional (`@fatec.sp.gov.br`) + confirmação por e-mail
- **Vínculo de dispositivo** (fingerprinting) — impede uso em múltiplos dispositivos
- **Registro de rosto** via câmera do navegador (face-api.js)
- **Check-in em palestras** com verificação facial
- **Check-in na feira de exposição** (1 por dia)
- **Dashboard** com pontuação, presenças e status da conta
- **Votação** no melhor projeto (única, irrevogável)

### Administrador
- Gerenciamento de **palestras** (CRUD)
- Gerenciamento de **projetos** (CRUD com upload de imagem)
- **Abrir/fechar votação**
- **Relatórios**: presenças por palestra, votos por projeto, ranking de pontos, listagem de alunos
- **Reset de dispositivo** e **reset facial** de alunos
- Gráficos interativos (Recharts)

### Segurança (Antifraude)
- Autenticação JWT com expiração de 12h
- Rate limiting em login, cadastro e votação
- Helmet (headers de segurança)
- CORS restrito ao frontend
- Vínculo 1 dispositivo ↔ 1 aluno (FingerprintJS)
- Verificação facial obrigatória para presença
- Votação com transação MongoDB (atomicidade)
- Detecção de voto duplicado por aluno e por dispositivo
- Sanitização de input (validator.js)
- Senhas com bcrypt (12 rounds)

---

## Stack Tecnológica

| Camada     | Tecnologia                         |
|------------|-------------------------------------|
| Backend    | Node.js + Express.js               |
| Banco      | MongoDB 7 (Mongoose)               |
| Frontend   | React 18 + React Router 6          |
| Facial     | face-api.js (TensorFlow.js)        |
| Device ID  | FingerprintJS                       |
| Gráficos   | Recharts                            |
| Container  | Docker + Docker Compose             |
| Proxy      | Nginx (produção)                    |

---

## Estrutura do Projeto

```
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── server.js
│       ├── models/          # Student, Lecture, Project, Attendance, Vote, VotingConfig
│       ├── routes/          # auth, lectures, projects, attendance, voting, dashboard, admin
│       ├── middleware/       # auth (JWT + device), rateLimiter
│       ├── utils/           # email (nodemailer)
│       └── seeds/           # admin.js (seed do admin)
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    └── src/
        ├── App.js
        ├── index.js / index.css
        ├── contexts/        # AuthContext
        ├── services/        # api (axios), fingerprint
        ├── components/      # Navbar
        └── pages/           # Login, Register, VerifyEmail, Dashboard, Lectures,
                             # Attendance, FaceRegister, Voting, AdminPanel,
                             # AdminLectures, AdminProjects, AdminReports
```

---

## Como Rodar

### Pré-requisitos
- Docker e Docker Compose instalados
- (Opcional) Node.js 20+ para desenvolvimento local

### 1. Configurar variáveis de ambiente
```bash
cp .env.example .env
# Edite o .env com suas credenciais de e-mail e segredo JWT
```

### 2. Subir com Docker Compose
```bash
docker-compose up --build -d
```

### 3. Criar usuário administrador
```bash
docker exec -it fatecweek-backend npm run seed
```

Credenciais padrão do admin:
- **RA:** `000000`
- **Senha:** `admin12345`
- ⚠️ **Troque a senha após o primeiro login!**

### 4. Acessar o sistema
- **Frontend:** http://localhost:3000
- **API:** http://localhost:3001/api/health

---

## Desenvolvimento Local (sem Docker)

```bash
# Terminal 1 — Backend
cd backend
npm install
cp ../.env.example ../.env
npm run dev

# Terminal 2 — Frontend
cd frontend
npm install
npm start
```

### Modelos de Reconhecimento Facial
Para o registro facial funcionar, baixe os modelos do face-api.js e coloque em `frontend/public/models/`:
- `tiny_face_detector_model-weights_manifest.json` + `.shard1`
- `face_landmark_68_model-weights_manifest.json` + `.shard1`
- `face_recognition_model-weights_manifest.json` + `.shard1`

Fonte: https://github.com/justadudewhohacks/face-api.js/tree/master/weights

---

## API Endpoints

### Autenticação
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/auth/register` | Cadastro de aluno |
| GET | `/api/auth/verify-email/:token` | Verificação de e-mail |
| POST | `/api/auth/login` | Login (vincula dispositivo) |
| GET | `/api/auth/me` | Dados do usuário logado |
| POST | `/api/auth/resend-verification` | Reenviar e-mail de verificação |

### Palestras
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/lectures` | Listar palestras |
| GET | `/api/lectures/:id` | Detalhe da palestra |
| POST | `/api/lectures` | Criar (admin) |
| PUT | `/api/lectures/:id` | Editar (admin) |
| DELETE | `/api/lectures/:id` | Desativar (admin) |

### Projetos
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/projects` | Listar projetos |
| POST | `/api/projects` | Criar (admin, multipart) |
| PUT | `/api/projects/:id` | Editar (admin) |
| DELETE | `/api/projects/:id` | Desativar (admin) |

### Presença
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/attendance/lecture/:id` | Check-in em palestra |
| POST | `/api/attendance/fair` | Check-in na feira |
| POST | `/api/attendance/register-face` | Registrar rosto |
| GET | `/api/attendance/my` | Minhas presenças |

### Votação
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/voting/status` | Status da votação |
| POST | `/api/voting/vote` | Votar |
| POST | `/api/voting/toggle` | Abrir/fechar (admin) |
| GET | `/api/voting/results` | Resultados (admin) |

### Admin
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/admin/overview` | Visão geral |
| GET | `/api/admin/students` | Listar alunos |
| GET | `/api/admin/attendance-report` | Relatório de presenças |
| GET | `/api/admin/voting-report` | Relatório de votação |
| GET | `/api/admin/points-ranking` | Ranking de pontos |
| PUT | `/api/admin/students/:id/reset-device` | Reset dispositivo |
| PUT | `/api/admin/students/:id/reset-face` | Reset facial |
| PUT | `/api/admin/students/:id/toggle-active` | Ativar/desativar aluno |

---

## Licença

Projeto desenvolvido para uso interno da Fatec.
