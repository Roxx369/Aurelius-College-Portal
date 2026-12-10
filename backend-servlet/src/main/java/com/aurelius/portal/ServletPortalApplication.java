package com.aurelius.portal;

import java.nio.file.Files;
import java.nio.file.Path;

import org.apache.catalina.Context;
import org.apache.catalina.Wrapper;
import org.apache.catalina.servlets.DefaultServlet;
import org.apache.catalina.startup.Tomcat;
import org.apache.tomcat.util.descriptor.web.FilterDef;
import org.apache.tomcat.util.descriptor.web.FilterMap;
import org.apache.catalina.webresources.DirResourceSet;
import org.apache.catalina.webresources.StandardRoot;
import org.apache.jasper.servlet.JasperInitializer;
import org.apache.jasper.servlet.JspServlet;

public final class ServletPortalApplication {
    private ServletPortalApplication() {
    }

    public static void main(String[] args) throws Exception {
        int port = Integer.parseInt(System.getProperty("server.port", "9090"));
        Path frontendRoot = Path.of(System.getProperty("portal.frontend.dir", ".."))
                .toAbsolutePath()
                .normalize();
        if (!Files.isRegularFile(frontendRoot.resolve("index.html"))) {
            throw new IllegalStateException("Frontend index.html was not found in " + frontendRoot
                    + ". Set -Dportal.frontend.dir to the portal root directory.");
        }

        Tomcat tomcat = new Tomcat();
        tomcat.setPort(port);
        tomcat.setBaseDir(Path.of("target", "tomcat").toAbsolutePath().toString());
        tomcat.getConnector();

        Path webAppRoot = Path.of("src", "main", "webapp").toAbsolutePath().normalize();
        if (!Files.isDirectory(webAppRoot)) {
            throw new IllegalStateException("Servlet web application directory was not found: " + webAppRoot);
        }
        Context context = tomcat.addContext("", webAppRoot.toString());
        context.setParentClassLoader(ServletPortalApplication.class.getClassLoader());
        context.addServletContainerInitializer(new JasperInitializer(), null);
        context.setUseHttpOnly(true);
        context.setSessionTimeout(20);
        context.addWelcomeFile("index.html");
        context.addMimeMapping("html", "text/html");
        context.addMimeMapping("css", "text/css");
        context.addMimeMapping("js", "text/javascript");
        context.addMimeMapping("json", "application/json");
        context.addMimeMapping("svg", "image/svg+xml");
        StandardRoot resources = new StandardRoot(context);
        resources.addPreResources(new DirResourceSet(resources, "/", frontendRoot.toString(), "/"));
        context.setResources(resources);
        FilterDef authenticationFilter = new FilterDef();
        authenticationFilter.setFilterName("authentication-filter");
        authenticationFilter.setFilter(new AuthenticationFilter());
        context.addFilterDef(authenticationFilter);
        FilterMap protectedRoutes = new FilterMap();
        protectedRoutes.setFilterName("authentication-filter");
        protectedRoutes.addURLPattern("/");
        protectedRoutes.addURLPattern("/index.html");
        protectedRoutes.addURLPattern("/api/*");
        context.addFilterMap(protectedRoutes);
        Wrapper staticFiles = Tomcat.addServlet(context, "default", new DefaultServlet());
        staticFiles.setLoadOnStartup(1);
        context.addServletMappingDecoded("/", "default");
        Wrapper jsp = Tomcat.addServlet(context, "jsp", new JspServlet());
        jsp.setLoadOnStartup(3);
        context.addServletMappingDecoded("*.jsp", "jsp");
        Tomcat.addServlet(context, "auth", new AuthServlet());
        context.addServletMappingDecoded("/auth/*", "auth");
        Tomcat.addServlet(context, "dashboard", new DashboardServlet());
        context.addServletMappingDecoded("/dashboard", "dashboard");
        Tomcat.addServlet(context, "portal-api", new PortalApiServlet());
        context.addServletMappingDecoded("/api/*", "portal-api");

        Database.initialize(Path.of(System.getProperty("portal.db.file", "data/aurelius.db")));
        PortalData.initialize(Path.of(System.getProperty("portal.data.file", "data/portal-data.json"))
                .toAbsolutePath().normalize());
        String adminSetupCode = AuthService.initialize(
                Path.of(System.getProperty("portal.users.file", "data/users.json")).toAbsolutePath().normalize());
        String adminRecoveryCode = AuthService.administratorRecoveryCode();
        tomcat.start();
        System.out.println("Aurelius Servlet portal running at http://localhost:" + port);
        if (adminSetupCode != null) {
            System.out.println("One-time administrator setup code: " + adminSetupCode);
            System.out.println("Set up the administrator at http://localhost:" + port + "/auth/setup-admin");
        }
        if (adminRecoveryCode != null) {
            System.out.println("One-time administrator recovery code (expires in 30 minutes): " + adminRecoveryCode);
            System.out.println("Recover the administrator at http://localhost:" + port + "/auth/recover-admin");
        }
        tomcat.getServer().await();
    }
}
