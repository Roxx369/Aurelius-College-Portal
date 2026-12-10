<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Create account | Aurelius College</title>
  <style>
    :root { color-scheme: dark; font-family: "Segoe UI", sans-serif; background: #0c1017; color: #e5e7eb; }
    body { min-height: 100vh; margin: 0; display: grid; place-items: center; padding: 24px; box-sizing: border-box; }
    main { width: min(100%, 460px); padding: 32px; box-sizing: border-box; border: 1px solid #263244; border-radius: 16px; background: #111722; box-shadow: 0 24px 70px #0006; }
    h1 { margin: 0 0 8px; font-size: 1.65rem; } p { color: #a6b0c0; line-height: 1.5; }
    label { display: block; margin: 16px 0 7px; color: #cbd5e1; font-size: .92rem; }
    input, select { width: 100%; padding: 12px; box-sizing: border-box; border: 1px solid #334155; border-radius: 8px; background: #0c1017; color: #f8fafc; font: inherit; }
    button { width: 100%; margin-top: 22px; padding: 12px; border: 0; border-radius: 8px; background: #f59e0b; color: #17120a; font: inherit; font-weight: 700; cursor: pointer; }
    a { color: #fbbf24; } .error { padding: 11px 13px; border-radius: 8px; background: #451a1a; color: #fecaca; }
    .back { display: block; margin-top: 20px; text-align: center; color: #a6b0c0; font-size: .9rem; }
  </style>
</head>
<body>
  <main>
    <h1>Create your account</h1>
    <p>Register as a student or faculty member. Passwords are hashed before they are stored.</p>
    <c:if test="${not empty error}"><p class="error" role="alert"><c:out value="${error}"/></p></c:if>
    <form id="servlet-register-form" action="${pageContext.request.contextPath}/auth/register" method="post">
      <input type="hidden" name="csrfToken" value="<c:out value='${csrfToken}'/>">
      <label for="name">Full name</label>
      <input id="name" name="name" type="text" autocomplete="name" minlength="2" maxlength="80" required>
      <label for="email">Institutional email</label>
      <input id="email" name="email" type="email" autocomplete="email" maxlength="254" required>
      <label for="role">Account type</label>
      <select id="role" name="role" required>
        <option value="student">Student</option>
        <option value="faculty">Faculty</option>
      </select>
      <label for="department">Department</label>
      <select id="department" name="department" required>
        <option value="Computer Science">Computer Science</option>
        <option value="Engineering">Engineering</option>
        <option value="Business">Business</option>
        <option value="Sciences">Sciences</option>
        <option value="Medicine">Medicine</option>
        <option value="Humanities">Humanities</option>
      </select>
      <label for="password">Password (8–128 characters)</label>
      <input id="password" name="password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required>
      <label for="confirmPassword">Confirm password</label>
      <input id="confirmPassword" name="confirmPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required>
      <button type="submit">Create account</button>
    </form>
    <a class="back" href="${pageContext.request.contextPath}/auth/login">Already registered? Sign in</a>
  </main>
  <script src="${pageContext.request.contextPath}/js/auth-validation.js" defer></script>
</body>
</html>
