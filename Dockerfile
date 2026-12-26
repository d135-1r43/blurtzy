FROM eclipse-temurin:25-jdk AS build
# unzip: the Maven wrapper's checksum is for the zip, which it only downloads if it can unpack it
# libatomic1: needed by Node
RUN apt-get update -qq && apt-get install -y -qq unzip libatomic1 >/dev/null && rm -rf /var/lib/apt/lists/*
# Quinoa builds the React frontend during the Maven build, so it needs Node
COPY --from=node:26-slim /usr/local/bin/node /usr/local/bin/node
COPY --from=node:26-slim /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
 && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx
WORKDIR /build
COPY . .
RUN --mount=type=cache,target=/root/.m2 --mount=type=cache,target=/root/.npm \
    ./mvnw -B -q package -DskipTests

FROM eclipse-temurin:25-jre
RUN useradd --system --uid 1001 blurtzy
USER blurtzy
WORKDIR /app
COPY --from=build /build/target/quarkus-app/ ./
EXPOSE 8080
CMD ["java", "-XX:MaxRAMPercentage=75", "-jar", "quarkus-run.jar"]
