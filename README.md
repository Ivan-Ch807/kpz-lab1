# Звіт до лабораторної роботи 1. Контейнеризація

| | |
|---|---|
| Студент (ПІБ) | Черненко Іван Олександрович |
| Група | ІПЗ-3.02 |
| GitHub | Ivan-Ch807 |
| Дата | 30.11.2026 |

## Варіант

```
LOGIN=ivan-ch807
STACK=node
DEPENDENCY=express
SINGLE_BASE=node:22
FINAL_BASE=node:22-slim
APP_PORT=5456
ENV_NAME=KPZ_KILO
TOKEN=286e2cd5
CHANGE_FIELD=violet
MEM_LIMIT_MB=112
```

## Середовище

| | |
|---|---|
| ОС хоста | Windows 11 + WSL 2 |
| Docker (Engine / Desktop), версія | Docker version 29.9.3, build 5457199 |
| Командний рядок (bash / PowerShell) | bash |

---

## Завдання 0. Перевірка середовища

```
Client:
 Version:           29.9.3
 API version:       1.56
 Go version:        go1.26.10
 Git commit:        5457199
 Built:             Tue Nov  3 21:46:10 2026
 OS/Arch:           windows/amd64
 Context:           desktop-linux

Server: Docker Desktop 4.100.1 (247138)
 Engine:
  Version:          29.9.3
  API version:      1.56 (minimum version 1.40)
  Go version:       go1.26.10
  Git commit:       70efc0e
  Built:            Tue Nov  3 21:41:42 2026
  OS/Arch:          linux/amd64
  Experimental:     false
 containerd:
  Version:          v2.4.2
  GitCommit:        b7a25261e029d68978bbf290df0a62fc819b3c51
 runc:
  Version:          1.5.3
  GitCommit:        v1.5.3-0-g46365c62
 docker-init:
  Version:          0.19.0
  GitCommit:        de40ad0
```

| | OS/Arch |
|---|---|
| Client | windows/amd64 |
| Server | linux/amd64|

### Пояснення: чому Client і Server мають саме такі значення OS/Arch.
- Клієнт (`Client`) запускається напряму в моїй основній операційній системі Windows, тому має значення `windows/amd64`. 
- Серверна частина (`Server`) працює у підсистемі WSL 2 на базі Linux, оскільки для роботи та ізоляції контейнерів потрібне саме ядро Linux, звідси й `linux/amd64`.

---

## Завдання 1. Контейнер зсередини і ззовні

```
$ docker run -d --name probe alpine:3.20 sleep 3600
Unable to find image 'alpine:3.20' locally
3.20: Pulling from library/alpine
25f1d6b1951a: Pulling fs layer
3a030ca3f633: Download complete
d4050d56ebf2: Download complete
25f1d6b1951a: Download complete
25f1d6b1951a: Pull complete
Digest: sha256:d9e853e87e55526f6b2917df91a2115c36dd7c696a35be12163d44e6e2a4b6bc
Status: Downloaded newer image for alpine:3.20
f0f3c3aec5ff8ddc4ccabaef0751ef8d13e59340bc41c7d9e5e640d05bc91e71

$ docker exec probe ps
PID   USER     TIME  COMMAND
    1 root      0:00 sleep 3600
    7 root      0:00 ps

$ docker top probe
UID                 PID                 PPID                C                   STIME               TTY                 TIME                CMD
root                634                 611                 0                   14:09               ?                   00:00:00            sleep 3600

$ docker inspect -f '{{.State.Pid}}' probe
634

$ docker exec probe hostname
f0f3c3aec5ff

$ docker ps --filter name=probe
CONTAINER ID   IMAGE         COMMAND        CREATED          STATUS          PORTS     NAMES
f0f3c3aec5ff   alpine:3.20   "sleep 3600"   23 seconds ago   Up 23 seconds             probe

$ docker rm -f probe
probe
```

| Джерело | PID процесу sleep |
|---|---|
| `docker exec probe ps` | 1 |
| `docker top probe` | 634 |
| `docker inspect` | 634 |

**Пояснення різниці номерів.**
- Усередині контейнера процеси ізольовані від основної системи, тому головний запущений процес (sleep 3600) отримує там порядковий номер PID 1.
- Команди docker top та docker inspect показують цей процес ззовні — з боку хостової системи (WSL 2), де він працює як звичайна програма зі своїм загальним системним номером 634.

**Звідки береться ім'я хоста контейнера.**
- Під час запуску Docker автоматично виділяє для контейнера окреме мережеве оточення й призначає йому власне ім'я хоста (hostname).
- За замовчуванням цим ім'ям стають перші 12 символів ідентифікатора самого контейнера (f0f3c3aec5ff), які збігаються зі значенням у стовпці CONTAINER ID виводу docker ps.

---

## Завдання 2. Застосунок і Dockerfile

Посилання на файли: [app/](app/), [Dockerfile](Dockerfile), [.dockerignore](.dockerignore)

**вивід curl http://localhost:8080/**
```
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
100    46  100    46    0     0    407      0 --:--:-- --:--:-- --:--:--   410{"token":"286e2cd5","hostname":"a83043c1bf9f"}
```

**вивід docker image ls kpz-app**
```
IMAGE            ID             DISK USAGE   CONTENT SIZE   EXTRA
kpz-app:single   6cdc857cb510       1.64GB          411MB   U
```

**вивід docker history kpz-app:single**
```
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
6cdc857cb510   3 minutes ago   CMD ["node" "index.js"]                         0B        buildkit.dockerfile.v0
<missing>      3 minutes ago   EXPOSE [5456/tcp]                               0B        buildkit.dockerfile.v0
<missing>      3 minutes ago   COPY app/ ./ # buildkit                         12.3kB    buildkit.dockerfile.v0
<missing>      3 minutes ago   RUN /bin/sh -c npm install --omit=dev # builвЂ¦   15.6MB    buildkit.dockerfile.v0
<missing>      4 minutes ago   COPY app/package*.json ./ # buildkit            12.3kB    buildkit.dockerfile.v0
<missing>      4 minutes ago   WORKDIR /app                                    8.19kB    buildkit.dockerfile.v0
<missing>      6 days ago      CMD ["node"]                                    0B        buildkit.dockerfile.v0
<missing>      6 days ago      ENTRYPOINT ["docker-entrypoint.sh"]             0B        buildkit.dockerfile.v0
<missing>      6 days ago      COPY docker-entrypoint.sh /usr/local/bin/ # вЂ¦   20.5kB    buildkit.dockerfile.v0
<missing>      6 days ago      RUN /bin/sh -c set -ex   && export GNUPGHOMEвЂ¦   5.41MB    buildkit.dockerfile.v0
<missing>      6 days ago      ENV YARN_VERSION=1.22.22                        0B        buildkit.dockerfile.v0
<missing>      6 days ago      RUN /bin/sh -c ARCH= && dpkgArch="$(dpkg --pвЂ¦   213MB     buildkit.dockerfile.v0
<missing>      6 days ago      ENV NODE_VERSION=22.23.5                        0B        buildkit.dockerfile.v0
<missing>      6 days ago      RUN /bin/sh -c groupadd --gid 1000 node   &&вЂ¦   69.6kB    buildkit.dockerfile.v0
<missing>      6 days ago      RUN /bin/sh -c set -ex;  apt-get update;  apвЂ¦   619MB     buildkit.dockerfile.v0
<missing>      6 days ago      RUN /bin/sh -c set -eux;  apt-get update;  aвЂ¦   194MB     buildkit.dockerfile.v0
<missing>      6 days ago      RUN /bin/sh -c set -eux;  apt-get update;  aвЂ¦   51.5MB    buildkit.dockerfile.v0
<missing>      7 days ago      # debian.sh --arch 'amd64' out/ 'bookworm' 'вЂ¦   133MB     debuerreotype 0.17
```

**Найбільший шар: яка інструкція, з чого складається.**

- Якщо брати весь образ цілком, найбільший шар (`619MB`) прийшов із базового образу `node:22` (інструкція `RUN apt-get update && apt-get install ...`) — він містить системні бібліотеки Debian, компілятори та утиліти для збірки пакетів.
- Серед інструкцій, доданих безпосередньо в моєму `Dockerfile`, найбільшим є шар (`15.6MB`) від команди `RUN npm install --omit=dev`, який складається з папки `node_modules` із бібліотекою `express` та її залежностями.
