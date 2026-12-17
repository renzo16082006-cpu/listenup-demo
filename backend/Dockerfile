# Etapa 1: compila el jar con el JDK completo.
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
COPY src src
# La caché de Maven se guarda entre builds para no volver a descargar las dependencias.
# Los tests se ejecutan fuera de la imagen (necesitan Docker para Testcontainers).
RUN --mount=type=cache,target=/root/.m2 sh ./mvnw -B -q package -DskipTests

# Etapa 2: imagen final solo con el JRE y el jar, ejecutada con un usuario sin privilegios.
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --no-create-home listenup
COPY --from=build /app/target/listenup-*.jar app.jar
USER listenup
# Para caber en 512 MB (Render free): el heap se queda en el 60 % de la memoria del contenedor
# y el resto es para lo que Java usa fuera del heap (clases, hilos...). Con el 75 % habría poco
# margen y el contenedor podría morir por falta de memoria. Se puede cambiar desde Render.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=60 -XX:+UseSerialGC -Xss512k"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
