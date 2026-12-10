<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Sign in | Aurelius College</title>
  <style>
    :root { color-scheme: dark; font-family: "Segoe UI", sans-serif; background: #0c1017; color: #e5e7eb; }
    body { min-height: 100vh; margin: 0; display: grid; place-items: center; padding: 24px; box-sizing: border-box; }
    main { width: min(100%, 420px); padding: 32px; box-sizing: border-box; border: 1px solid #263244; border-radius: 16px; background: #111722; box-shadow: 0 24px 70px #0006; }
    h1 { margin: 0 0 8px; font-size: 1.65rem; } p { color: #a6b0c0; line-height: 1.5; }
    label { display: block; margin: 18px 0 7px; color: #cbd5e1; font-size: .92rem; }
    input, select { width: 100%; padding: 12px; box-sizing: border-box; border: 1px solid #334155; border-radius: 8px; background: #0c1017; color: #f8fafc; font: inherit; }
    button { width: 100%; margin-top: 22px; padding: 12px; border: 0; border-radius: 8px; background: #f59e0b; color: #17120a; font: inherit; font-weight: 700; cursor: pointer; }
    a { color: #fbbf24; } .notice, .error { padding: 11px 13px; border-radius: 8px; } .notice { background: #123729; color: #a7f3d0; } .error { background: #451a1a; color: #fecaca; }
    .links { display: flex; justify-content: space-between; gap: 12px; margin-top: 18px; font-size: .92rem; }
    .back { display: block; margin-top: 25px; text-align: center; color: #a6b0c0; font-size: .9rem; }
  </style>
</head>
<body>
  <main>
    <h1>Welcome back</h1>
    <p>Sign in with your Aurelius account to open the college portal.</p>
    <c:if test="${not empty notice}"><p class="notice" role="status"><c:out value="${notice}"/></p></c:if>
    <c:if test="${not empty error}"><p class="error" role="alert"><c:out value="${error}"/></p></c:if>
    <form id="servlet-login-form" action="${pageContext.request.contextPath}/auth/login" method="post">
      <input type="hidden" name="csrfToken" value="<c:out value='${csrfToken}'/>">
      <label for="email">Email</label>
      <input id="email" name="email" type="email" autocomplete="username" maxlength="254" required>
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required>
      <button type="submit">Sign in</button>
    </form>
    <div class="links"><span>New to Aurelius?</span><a href="${pageContext.request.contextPath}/auth/register">Create an account</a></div>
    <c:if test="${adminSetupAvailable}">
      <div class="links"><span>Initial setup</span><a href="${pageContext.request.contextPath}/auth/setup-admin">Set up administrator</a></div>
    </c:if>
    <div class="links"><span>Administrator access</span><a href="${pageContext.request.contextPath}/auth/recover-admin">Recover administrator account</a></div>
    <a class="back" href="${pageContext.request.contextPath}/">Back to the college portal</a>
  </main>
  <script src="${pageContext.request.contextPath}/js/auth-validation.js" defer></script>
</body>
</html>
