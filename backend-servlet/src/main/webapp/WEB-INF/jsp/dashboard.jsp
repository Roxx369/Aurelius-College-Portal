<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Dashboard | Aurelius College</title>
  <style>
    :root { color-scheme: dark; font-family: "Segoe UI", sans-serif; background: #0c1017; color: #e5e7eb; }
    body { min-height: 100vh; margin: 0; padding: 32px 20px; box-sizing: border-box; }
    main { width: min(100%, 880px); margin: 0 auto; }
    header, section { padding: 24px; border: 1px solid #263244; border-radius: 14px; background: #111722; }
    header { display: flex; justify-content: space-between; align-items: center; gap: 20px; }
    h1, h2 { margin-top: 0; } h1 { font-size: 1.7rem; } p { color: #a6b0c0; }
    .role { display: inline-block; padding: 5px 10px; border-radius: 999px; background: #422f0b; color: #fcd34d; text-transform: capitalize; }
    button { padding: 10px 15px; border: 1px solid #475569; border-radius: 8px; background: transparent; color: #f8fafc; font: inherit; cursor: pointer; }
    section { margin-top: 20px; } a { color: #fbbf24; }
    @media (max-width: 560px) { header { align-items: flex-start; flex-direction: column; } }
  </style>
</head>
<body>
  <main>
    <header>
      <div>
        <h1>Aurelius College Dashboard</h1>
        <p>Signed in as <strong><c:out value="${userName}"/></strong>
          (<c:out value="${userEmail}"/>)</p>
        <span class="role"><c:out value="${userRole}"/></span>
      </div>
      <form action="${pageContext.request.contextPath}/auth/logout" method="post">
        <input type="hidden" name="csrfToken" value="<c:out value='${csrfToken}'/>">
        <button type="submit">Sign out</button>
      </form>
    </header>
    <section>
      <h2>Your session is active</h2>
      <p>This page is served by a JSP and requires an authenticated server-side session. Refreshing the page keeps you signed in until you log out or the session expires.</p>
      <p><a href="${pageContext.request.contextPath}/">Open the college portal</a></p>
    </section>
  </main>
</body>
</html>
