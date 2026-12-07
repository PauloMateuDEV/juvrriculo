# 🚀 Guia de Deploy no Netlify + Firebase - JUVrrículo SEJUVIR

A aplicação roda **100% no Firebase** (Firebase Authentication com Login Google + Cloud Firestore) tanto no **Google AI Studio** quanto em produção no **Netlify**, preservando todos os currículos e vagas no Firestore.

---

## 1. Domínios Autorizados no Firebase Authentication

No console do **Firebase** (`pontos-tj`) ➡️ **Authentication** ➡️ **Settings** ➡️ **Authorized domains**, garanta que o domínio do seu site no Netlify (ex.: `seu-site.netlify.app` ou seu domínio próprio) esteja na lista de domínios autorizados para permitir o login com Google (`signInWithPopup`).

---

## 2. Regras de Segurança no Firestore

As regras de segurança estão versionadas em `firestore.rules` (database `ai-studio-juvrrculosejuvir-ecb09a7a-8b61-4ef7-8ebb-04e74996e372`), garantindo:
- Leitura pública apenas do mural de vagas ativas (`job_requests`) e dos contadores públicos não-PII (`public_stats/summary`).
- Acesso a currículos (`profiles`) restrito ao próprio candidato autenticado, empresas credenciadas (`recruiter`) e administração SEJUVIR (`admin`).

---

## 3. Build e Verificação no Netlify

- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Functions directory:** `netlify/functions`

Após o deploy, acesse `https://seu-site.netlify.app/api/health` e confirme **HTTP 200** com `"engine": "Firebase Firestore"` e `"status": "ok"`.
