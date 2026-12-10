<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Set up administrator | Aurelius College</title>
  <style>
    :root { color-scheme: dark; font-family: "Segoe UI", sans-serif; background: #0c1017; color: #e5e7eb; }
    body { min-height: 100vh; margin: 0; display: grid; place-items: center; padding: 24px; box-sizing: border-box; }
    main { width: min(100%, 460px); padding: 32px; box-sizing: border-box; border: 1px solid #263244; border-radius: 16px; background: #111722; box-shadow: 0 24px 70px #0006; }
    h1 { margin: 0 0 8px; font-size: 1.65rem; } p { color: #a6b0c0; line-height: 1.5; }
    label { display: block; margin: 16px 0 7px; color: #cbd5e1; font-size: .92rem; }
    input { width: 100%; padding: 12px; box-sizing: border-box; border: 1px solid #334155; border-radius: 8px; background: #0c1017; color: #f8fafc; font: inherit; }
    button { width: 100%; margin-top: 22px; padding: 12px; border: 0; border-radius: 8px; background: #f59e0b; color: #17120a; font: inherit; font-weight: 700; cursor: pointer; }
    a { color: #fbbf24; } .error { padding: 11px 13px; border-radius: 8px; background: #451a1a; color: #fecaca; }
    .back { display: block; margin-top: 20px; text-align: center; color: #a6b0c0; font-size: .9rem; }
  </style>
</head>
<body>
  <main>
    <h1>Set up the Aurelius administrator</h1>
    <p>Enter the one-time setup code printed in the server console. Setup is disabled after the administrator account is created.</p>
    <c:if test="${not empty error}"><p class="error" role="alert"><c:out value="${error}"/></p></c:if>
    <form id="servlet-account-form" action="${pageContext.request.contextPath}/auth/setup-admin" method="post">
      <input type="hidden" name="csrfToken" value="<c:out value='${csrfToken}'/>">
      <label for="setupCode">One-time setup code</label>
      <input id="setupCode" name="setupCode" type="password" autocomplete="off" required>
      <label for="name">Full name</label>
      <input id="name" name="name" type="text" autocomplete="name" minlength="2" maxlength="80" required>
      <label for="email">Administrator email</label>
      <input id="email" name="email" type="email" autocomplete="email" maxlength="254" required>
      <label for="password">Password (8–128 characters)</label>
      <input id="password" name="password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required>
      <label for="confirmPassword">Confirm password</label>
      <input id="confirmPassword" name="confirmPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required>
      <button type="submit">Create administrator account</button>
    </form>
    <a class="back" href="${pageContext.request.contextPath}/auth/login">Back to sign in</a>
  </main>
  <script src="${pageContext.request.contextPath}/js/auth-validation.js" defer></script>
</body>
</html>
