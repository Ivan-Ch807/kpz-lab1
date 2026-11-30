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

---

## Завдання 3. Кеш збірки

Посилання: [Dockerfile.bad](Dockerfile.bad)

**Прогноз до сценарію 3.3.**
- Кроки FROM, WORKDIR, COPY app/package*.json ./ та RUN npm install --omit=dev візьмуться з кешу (CACHED), оскільки файли залежностей не змінювалися.
- Заново виконається лише крок COPY app/ ./, бо змінився вміст файлу app/index.js.

**Прогноз до сценарію 3.4.**
- Кроки FROM та WORKDIR залишаться в кеші (CACHED), але інструкція COPY app/ ./ виконається заново через зміну коду в app/index.js.
- Оскільки інструкція COPY app/ ./ інвалідує кеш для всіх наступних шарів, команда RUN npm install --omit=dev також запуститься з нуля замість використання кешу.

---

| № | Кроки з кешу (CACHED) | Кроки виконано | Загальний час, с |
|---|---|---|---|
| 3.1 | `#6` (`[2/5] WORKDIR /app`) | `#5` (`FROM`), `#7` (`COPY package*.json`), `#8` (`RUN npm install`), `#9` (`COPY app/`) | 12.2 |
| 3.2 | `#6` (`[2/5] WORKDIR`), `#7` (`[3/5] COPY package*.json`), `#8` (`[4/5] RUN npm install`), `#9` (`[5/5] COPY app/`) | немає (лише метадані та експорт) | 1.1 |
| 3.3 | `#6` (`[2/5] WORKDIR`), `#7` (`[3/5] COPY package*.json`), `#8` (`[4/5] RUN npm install`) | `#9` (`[5/5] COPY app/ ./`) | 2.2 |
| 3.4 | `#6` (`[2/4] WORKDIR /app`) | `#7` (`[3/4] COPY app/ ./`), `#8` (`[4/4] RUN npm install --omit=dev`) | 9.0 |

<details><summary>Вивід збірок</summary>

### 3.1. Збірка без використання кешу
```
#0 building with "desktop-linux" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 173B 0.1s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/node:22
#2 DONE 1.4s

#3 [internal] load .dockerignore
#3 transferring context: 122B 0.0s done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 93B 0.0s done
#4 DONE 0.0s

#5 [1/5] FROM docker.io/library/node:22@sha256:7c400d78797d8cbe3f6bb21d2227b86af4cd24b0014cc9f62ff989cc16de988e
#5 resolve docker.io/library/node:22@sha256:7c400d78797d8cbe3f6bb21d2227b86af4cd24b0014cc9f62ff989cc16de988e 0.1s done
#5 DONE 0.1s

#6 [2/5] WORKDIR /app
#6 CACHED

#7 [3/5] COPY app/package*.json ./
#7 DONE 0.1s

#8 [4/5] RUN npm install --omit=dev
#8 7.626
#8 7.626 added 68 packages, and audited 69 packages in 6s
#8 7.627
#8 7.627 18 packages are looking for funding
#8 7.627   run `npm fund` for details
#8 7.637
#8 7.637 found 0 vulnerabilities
#8 7.644 npm notice
#8 7.644 npm notice New major version of npm available! 10.9.9 -> 12.2.3
#8 7.644 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
#8 7.644 npm notice To update run: npm install -g npm@12.2.3
#8 7.644 npm notice
#8 DONE 7.9s

#9 [5/5] COPY app/ ./
#9 DONE 0.1s

#10 exporting to image
#10 exporting layers
#10 exporting layers 0.9s done
#10 exporting manifest sha256:eca5538b4cb0e0f8ace43e614bd60a6f01ac041f4b814476ca92bb173c4566f9 0.1s done
#10 exporting config sha256:2aedd73db9554e9629390e9d8696c83e3b5f60964ab652d02b74f1bcc73acb3b 0.0s done
#10 exporting attestation manifest sha256:7df63cce90b2de680cac4cccfcc1dfa3c46c22d99a94ed2af9c789b1cd523432
#10 exporting attestation manifest sha256:7df63cce90b2de680cac4cccfcc1dfa3c46c22d99a94ed2af9c789b1cd523432 0.0s done
#10 exporting manifest list sha256:fa1f48d96d1ffa138def6658e81d75aa39782fecc9cbfda57a5ec4ffe2d2dfee 0.0s done
#10 naming to docker.io/library/kpz-app:single 0.0s done
#10 unpacking to docker.io/library/kpz-app:single
#10 unpacking to docker.io/library/kpz-app:single 1.2s done
#10 DONE 2.5s
```

### 3.2. Повторна збірка без жодних змін у файлах
```
#0 building with "desktop-linux" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 173B 0.0s done
#1 DONE 0.0s

#2 [internal] load metadata for docker.io/library/node:22
#2 DONE 0.7s

#3 [internal] load .dockerignore
#3 transferring context: 122B 0.0s done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 93B 0.0s done
#4 DONE 0.0s

#5 [1/5] FROM docker.io/library/node:22@sha256:7c400d78797d8cbe3f6bb21d2227b86af4cd24b0014cc9f62ff989cc16de988e
#5 resolve docker.io/library/node:22@sha256:7c400d78797d8cbe3f6bb21d2227b86af4cd24b0014cc9f62ff989cc16de988e 0.0s done
#5 DONE 0.1s

#6 [2/5] WORKDIR /app
#6 CACHED

#7 [3/5] COPY app/package*.json ./
#7 CACHED

#8 [4/5] RUN npm install --omit=dev
#8 CACHED

#9 [5/5] COPY app/ ./
#9 CACHED

#10 exporting to image
#10 exporting layers 0.0s done
#10 exporting manifest sha256:eca5538b4cb0e0f8ace43e614bd60a6f01ac041f4b814476ca92bb173c4566f9 done
#10 exporting config sha256:2aedd73db9554e9629390e9d8696c83e3b5f60964ab652d02b74f1bcc73acb3b done
#10 exporting attestation manifest sha256:017146da209da9329fe84066d783afce40655352f738213310556960fbdce825 0.0s done
#10 exporting manifest list sha256:2cf7f1dddac3ee95ffec554d8a7c0650706d8b4c7e0c012453772084c223a8ac 0.0s done
#10 naming to docker.io/library/kpz-app:single
#10 naming to docker.io/library/kpz-app:single done
#10 unpacking to docker.io/library/kpz-app:single 0.0s done
#10 DONE 0.3s
```

### Сценарій 3.3
```
#0 building with "desktop-linux" instance using docker driver

#1 [internal] load build definition from Dockerfile
#1 transferring dockerfile: 173B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/node:22
#2 DONE 1.2s

#3 [internal] load .dockerignore
#3 transferring context: 122B 0.0s done
#3 DONE 0.0s

#4 [internal] load build context
#4 transferring context: 440B 0.0s done
#4 DONE 0.1s

#5 [1/5] FROM docker.io/library/node:22@sha256:7c400d78797d8cbe3f6bb21d2227b86af4cd24b0014cc9f62ff989cc16de988e
#5 resolve docker.io/library/node:22@sha256:7c400d78797d8cbe3f6bb21d2227b86af4cd24b0014cc9f62ff989cc16de988e 0.1s done
#5 DONE 0.1s

#6 [2/5] WORKDIR /app
#6 CACHED

#7 [3/5] COPY app/package*.json ./
#7 CACHED

#8 [4/5] RUN npm install --omit=dev
#8 CACHED

#9 [5/5] COPY app/ ./
#9 DONE 0.1s

#10 exporting to image
#10 exporting layers
#10 exporting layers 0.2s done
#10 exporting manifest sha256:3f441c3c4d234c3d5b512ce5013489f8fe824260f36e02438bf1f8a3a2c1b57c 0.0s done
#10 exporting config sha256:780493bec6918252bdb5e2f5122b1bd5fd6db5473b55d88da563e05fcb332ce3 0.0s done
#10 exporting attestation manifest sha256:805602a042cc80459c6a51589a55d51803e6012398d449aadf0ad3041e50bc99 0.0s done
#10 exporting manifest list sha256:527e4f16dee79694d7392dae0416dd0c8a633a816bef16b2e047726253ae6507
#10 exporting manifest list sha256:527e4f16dee79694d7392dae0416dd0c8a633a816bef16b2e047726253ae6507 0.0s done
#10 naming to docker.io/library/kpz-app:single done
#10 unpacking to docker.io/library/kpz-app:single
#10 unpacking to docker.io/library/kpz-app:single 0.2s done
#10 DONE 0.6s
```

### Сценарій 3.4 (друга збірка)
```
#0 building with "desktop-linux" instance using docker driver

#1 [internal] load build definition from Dockerfile.bad
#1 transferring dockerfile: 148B 0.0s done
#1 DONE 0.1s

#2 [internal] load metadata for docker.io/library/node:22
#2 DONE 0.7s

#3 [internal] load .dockerignore
#3 transferring context: 122B 0.0s done
#3 DONE 0.0s

#4 [internal] load build context
#4 DONE 0.0s

#5 [1/4] FROM docker.io/library/node:22@sha256:7c400d78797d8cbe3f6bb21d2227b86af4cd24b0014cc9f62ff989cc16de988e
#5 resolve docker.io/library/node:22@sha256:7c400d78797d8cbe3f6bb21d2227b86af4cd24b0014cc9f62ff989cc16de988e 0.0s done
#5 DONE 0.1s

#4 [internal] load build context
#4 transferring context: 441B 0.0s done
#4 DONE 0.0s

#6 [2/4] WORKDIR /app
#6 CACHED

#7 [3/4] COPY app/ ./
#7 DONE 0.2s

#8 [4/4] RUN npm install --omit=dev
#8 5.679
#8 5.679 added 68 packages, and audited 69 packages in 5s
#8 5.679
#8 5.679 18 packages are looking for funding
#8 5.679   run `npm fund` for details
#8 5.682
#8 5.682 found 0 vulnerabilities
#8 5.689 npm notice
#8 5.689 npm notice New major version of npm available! 10.9.9 -> 12.2.3
#8 5.689 npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.3
#8 5.689 npm notice To update run: npm install -g npm@12.2.3
#8 5.689 npm notice
#8 DONE 5.9s

#9 exporting to image
#9 exporting layers
#9 exporting layers 0.8s done
#9 exporting manifest sha256:bbb644e7f5bd6b28b5222dfbff2bd1d0e1b3ac38ef4c7a41cd94cd2a1dbfea88 0.0s done
#9 exporting config sha256:1724beac5dd63762536623105c1ffdd3b0b70eeb4605701755ccd4821494a6dd 0.0s done
#9 exporting attestation manifest sha256:98ee99a252cdad72475a776d34df6acb6bd536617700751cafa6ebb6d8bc0eec
#9 exporting attestation manifest sha256:98ee99a252cdad72475a776d34df6acb6bd536617700751cafa6ebb6d8bc0eec 0.0s done
#9 exporting manifest list sha256:589081e3840855e5265cde6a37ef532d54991fdc45642756f49fb3217a664d3e 0.0s done
#9 naming to docker.io/library/kpz-app:bad done
#9 unpacking to docker.io/library/kpz-app:bad
#9 unpacking to docker.io/library/kpz-app:bad 0.9s done
#9 DONE 2.0s
```

</details>

**Порівняння прогнозу з результатом. Чим пояснюється різниця 3.3 і 3.4.**
- Прогноз повністю підтвердився: у сценарії 3.3 заново виконалося лише копіювання коду, а в 3.4 після зміни одного рядка в `app/index.js` довелося повторно завантажувати та встановлювати всі пакети `npm`.
- Різниця пояснюється тим, що Docker кешує шари послідовно: коли змінюється файл на ранньому етапі (`COPY app/ ./` у `Dockerfile.bad`), кеш скидається для всіх наступних інструкцій, навіть якщо `package.json` не змінювався.

---

## Завдання 4. Багатоетапна збірка

Посилання: [Dockerfile.multi](Dockerfile.multi)

**вивід curl для kpz-app:multi**
```
  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current
                                 Dload  Upload   Total   Spent    Left  Speed
100    61  100    61    0     0    802      0 --:--:-- --:--:-- --:--:--   813{"token":"286e2cd5","hostname":"378b9aac1c7a","violet":false}
```

**вивід docker image ls kpz-app**
```
IMAGE            ID             DISK USAGE   CONTENT SIZE   EXTRA
kpz-app:bad      589081e38408       1.64GB          411MB
kpz-app:multi    daecdece888c        332MB         80.6MB
kpz-app:single   527e4f16dee7       1.64GB          411MB
```

**вивід docker history kpz-app:multi**
```
IMAGE          CREATED         CREATED BY                                      SIZE      COMMENT
daecdece888c   4 minutes ago   CMD ["node" "index.js"]                         0B        buildkit.dockerfile.v0
<missing>      4 minutes ago   EXPOSE [5456/tcp]                               0B        buildkit.dockerfile.v0
<missing>      4 minutes ago   COPY app/ ./ # buildkit                         16.4kB    buildkit.dockerfile.v0
<missing>      4 minutes ago   COPY /app/node_modules ./node_modules # builвЂ¦   4.59MB    buildkit.dockerfile.v0
<missing>      5 minutes ago   WORKDIR /app                                    8.19kB    buildkit.dockerfile.v0
<missing>      6 days ago      CMD ["node"]                                    0B        buildkit.dockerfile.v0
<missing>      6 days ago      ENTRYPOINT ["docker-entrypoint.sh"]             0B        buildkit.dockerfile.v0
<missing>      6 days ago      COPY docker-entrypoint.sh /usr/local/bin/ # вЂ¦   20.5kB    buildkit.dockerfile.v0
<missing>      6 days ago      RUN /bin/sh -c set -ex   && savedAptMark="$(вЂ¦   7.33MB    buildkit.dockerfile.v0
<missing>      6 days ago      ENV YARN_VERSION=1.22.22                        0B        buildkit.dockerfile.v0
<missing>      6 days ago      RUN /bin/sh -c ARCH= OPENSSL_ARCH= && dpkgArвЂ¦   154MB     buildkit.dockerfile.v0
<missing>      6 days ago      ENV NODE_VERSION=22.23.5                        0B        buildkit.dockerfile.v0
<missing>      6 days ago      RUN /bin/sh -c groupadd --gid 1000 node   &&вЂ¦   69.6kB    buildkit.dockerfile.v0
<missing>      7 days ago      # debian.sh --arch 'amd64' out/ 'bookworm' 'вЂ¦   85.3MB    debuerreotype 0.17
```

| Образ | Базовий образ | Розмір |
|---|---|---|
| single | `node:22` | 1.64GB (content size: 411MB) |
| multi | `node:22-slim` | 332MB (content size: 80.6MB) |

**Що є в single і відсутнє в multi (кожен пункт з підтвердженням).**

| № | Що | Як перевірено |
|---|---|---|
| 1 | Система контролю версій `git` | Команда `docker run --rm kpz-app:single git --version` вивела `git version 2.39.5`, а в `kpz-app:multi` утиліта відсутня (скрипт `docker-entrypoint.sh` не знайшов її в `PATH` і передав як аргумент у `node`, що дало `Error: Cannot find module '/app/git'`). |
| 2 | Компілятор C/C++ `gcc` | Команда `docker run --rm kpz-app:single gcc --version` повернула `gcc (Debian 12.2.0-14+deb12u1) 12.2.0`, тоді як у `kpz-app:multi` бінарний файл `gcc` відсутній (`Cannot find module '/app/gcc'`). |
| 3 | Утиліта для HTTP-запитів `curl` та великі шари системних пакетів Debian (`619MB` і `194MB`) | Команда `docker run --rm kpz-app:single curl --version` вивела `curl 7.88.1`, у `kpz-app:multi` вона відсутня (`Cannot find module '/app/curl'`), а у виводі `docker history kpz-app:multi` немає відповідних шарів `apt-get` із повного образу `node:22`. |

---

## Завдання 5. Ліміт пам'яті

Ліміт: 112 МБ

| N, МБ | Код завершення |
|---|---|
| ліміт / 2 = 56 | 0 |
| ліміт × 2 = 224 | 137 |

```
OOMKilled=true Exit=137
```

Пошук максимального N:

| Спроба | N, МБ | Код завершення |
|---|---|---|
| 1 | 84 | 0 |
| 2 | 98 | 0 |
| 3 | 105 | 0 |
| 4 | 109 | 137 |
| 5 | 107 | 0 |
| 6 | 108 | 137 |

Максимальне N, що завершується з кодом 0: 107 МБ

**Що означає код завершення і як його отримано.**
- Код `0` означає успішне виконання команди без перевищення виділеної пам'яті, а код `137` формується ядром Linux як `128 + 9`, де `9` — це сигнал примусового завершення `SIGKILL`.
- Коли контейнер намагається виділити більше ніж `112` МБ без можливості використати swap, механізм ядра **OOM Killer** миттєво вбиває процес цим сигналом і фіксує подію прапорцем `OOMKilled=true`.

**Чому максимальне N менше за ліміт, на що витрачається різниця.**
- Ліміт у `112` МБ обмежує загальне споживання оперативної пам'яті всього контейнера, а не лише самого байтового масиву `b` у програмі.
- Різниця близько `5` МБ витрачається на запуск самого інтерпретатора Python 3.12, завантаження системних бібліотек, внутрішні об'єкти середовища виконання та накладні витрати контейнера.

---

## Завдання 6. PID 1 і сигнали

**Прогноз часу зупинки.**

| Конфігурація | Прогноз, с |
|---|---|
| А. exec-форма | ~10|
| Б. через shell | ~10|
| В. з `--init` | < 1|

| Конфігурація | Дерево процесів (`docker top`) | Час зупинки, с | Код завершення |
|---|---|---|---|
| А | `PID 3035 (PPID 3012): node index.js` | 3.89 | 137 |
| Б | `PID 3133 (PPID 3110): sh -c node index.js`<br>`PID 3150 (PPID 3133): node index.js` | 3.82 | 137 |
| В | `PID 3232 (PPID 3208): /sbin/docker-init -- docker-entrypoint.sh node index.js`<br>`PID 3246 (PPID 3232): node index.js` | 0.74 | 143 |

**Пояснення результату А.**
- У режимі exec-форми процес `node index.js` запускається безпосередньо як `PID 1` усередині контейнера, тому сигнал `SIGTERM` від команди `docker stop` надходить прямо йому.
- Оскільки ядро Linux не застосовує стандартну дію завершення до `PID 1`, а в коді застосунку немає власного обробника `SIGTERM`, Node.js ігнорує сигнал, Docker вичікує таймаут зупинки і примусово завершує процес сигналом `SIGKILL` (код завершення `137` = `128 + 9`).

**Пояснення результату Б.**
- При запуску через оболонку `PID 1` отримує процес `sh`, а `node index.js` працює як його дочірній процес (`PPID 3133`), тому `SIGTERM` від Docker надходить саме оболонці `sh`.
- Оболонка `sh` у ролі `PID 1` не пересилає `SIGTERM` дочірньому процесу Node.js і не завершується сама, через що контейнер знову зупиняється лише після закінчення таймауту примусовим сигналом `SIGKILL` (код `137`).

**Пояснення результату В.**
- Прапорець `--init` запускає як `PID 1` легковажний init-процес `docker-init`, а `node index.js` працює як його дочірній процес зі звичайним системним PID (`PPID 3232`).
- `docker-init` перехоплює `SIGTERM` від Docker і коректно передає його в `node`, для якого (оскільки він уже не `PID 1`) спрацьовує стандартна реакція ядра Linux — миттєве завершення за `0.74` с із кодом `143` (`128 + 15` для `SIGTERM`).

---

## Завдання 7. Публікація в registry

| | |
|---|---|
| Коміт | `6a7b81d` |
| Образ | `ghcr.io/ivan-ch807/kpz-app:6a7b81d` |
| Дайджест | `sha256:daecdece888ccae1a943a33792535b1b8136caaa74713ba4cca20660c94895dd` |
| Посилання на пакет | https://github.com/users/ivan-ch807/packages/container/package/kpz-app |

**вивід docker push**
```
The push refers to repository [ghcr.io/ivan-ch807/kpz-app]
...
44136fa355b3: Pushed
a91b0b7a8766: Pushed
f77d6a3220ba: Pushed
6ab344e3c845: Pushed
30af654e92d3: Pushed
c76b57cce820: Pushed
b1dd3d113aab: Pushed
f1ba352bd2d9: Pushed
fdf85644c35d: Pushed
39c6e77e2b8a: Pushed
6a7b81d: digest: sha256:daecdece888ccae1a943a33792535b1b8136caaa74713ba4cca20660c94895dd size: 856
```

| Публікація `demo` | Дайджест |
|---|---|
| перша | `sha256:daecdece888ccae1a943a33792535b1b8136caaa74713ba4cca20660c94895dd` |
| друга | `sha256:90d49ab1220164cf4177b1f9237b352eb4981d9db9662e5545830d1e084eb985` |

**вивід docker pull за першим дайджестом**
```
ghcr.io/ivan-ch807/kpz-app@sha256:daecdece888ccae1a943a33792535b1b8136caaa74713ba4cca20660c94895dd: Pulling from ivan-ch807/kpz-app
b1dd3d113aab: Pulling fs layer
c76b57cce820: Pulling fs layer
a91b0b7a8766: Pulling fs layer
39c6e77e2b8a: Pulling fs layer
f1ba352bd2d9: Pulling fs layer
30af654e92d3: Pulling fs layer
6ab344e3c845: Pulling fs layer
fdf85644c35d: Pulling fs layer
6ab344e3c845: Already exists
fdf85644c35d: Already exists
c76b57cce820: Already exists
b1dd3d113aab: Already exists
f1ba352bd2d9: Already exists
a91b0b7a8766: Already exists
39c6e77e2b8a: Already exists
30af654e92d3: Already exists
44136fa355b3: Already exists
c76b57cce820: Pull complete
f77d6a3220ba: Download complete
Digest: sha256:daecdece888ccae1a943a33792535b1b8136caaa74713ba4cca20660c94895dd
Status: Downloaded newer image for ghcr.io/ivan-ch807/kpz-app@sha256:daecdece888ccae1a943a33792535b1b8136caaa74713ba4cca20660c94895dd
ghcr.io/ivan-ch807/kpz-app@sha256:daecdece888ccae1a943a33792535b1b8136caaa74713ba4cca20660c94895dd
```

**Що отримає користувач за тегом demo і чому таке розгортання не відтворюване.**
- Користувач, який виконає `docker pull ghcr.io/ivan-ch807/kpz-app:demo`, отримає найновішу версію образу з другим дайджестом (`sha256:90d49ab...`, де `violet: true`), оскільки тег `demo` є змінним вказівником і під час повторного `docker push` перезаписався на новий маніфест.
- Розгортання за таким тегом не є відтворюваним, бо в різний час той самий тег підтягує різний код; забезпечити ідентичність середовища на різних вузлах дозволяє фіксація незмінного SHA-256 дайджесту або унікального тегу коміту.

---

## Питання, яке лишилось без відповіді

| | |
|---|---|
| Питання | Чому під час збірки образу з прапорцем `--no-cache` у сценарії 3.1 (`docker build --no-cache --progress=plain -t kpz-app:single .`) крок `#6 [2/5] WORKDIR /app` усе одно позначився як `CACHED`, тоді як усі інші інструкції виконались заново? |
| До якого рядка звіту прив'язане | Завдання 3, таблиця результатів, рядок `3.1` (стовпець «Кроки з кешу (CACHED)» — `#6 ([2/5] WORKDIR /app)`). |
| Що зроблено, щоб відповісти | Звірено повний лог збірки 3.1 із прапорцем `--progress=plain` та перевірено поведінку інших кроків (`COPY`, `RUN`), які дійсно запустилися без використання кешу. |
| Де зупинились | На рівні спостереження зафіксовано, що зміна метаданих робочої директорії не інвалідується прапорцем `--no-cache` у BuildKit, але не перевірялося у документації чи вихідному коді BuildKit, чи повторно використовується при цьому порожній шар з попередньої збірки, чи генерується новий дескриптор метаданих без запуску контейнера. |

## Декларація використання ШІ

| Завдання | ШІ використовувався (так / ні) | Інструмент | Для чого |
|---|---|---|---|
| 0–1 | так | Gemini | Пояснення різниці `OS/Arch` клієнта Windows і сервера WSL 2 та ізоляції `PID namespace` |
| 2 | так | Gemini | Генерація шаблону Express-застосунку (`app/package.json`, `app/index.js`), одностадійного `Dockerfile` та `.dockerignore` |
| 3 | так | Gemini | Формулювання прогнозів кешування та створення `Dockerfile.bad` для перевірки інвалідації шарів |
| 4 | так | Gemini | Складання багатоетапного `Dockerfile.multi` (`node:22` → `node:22-slim`) та підбір команд для перевірки відмінностей образів |
| 5 | так | Gemini | Написання bash-скрипта бінарного пошуку для визначення максимального цілого `N` (`107` МБ) у межах ліміту `112` МБ |
| 6 | так | Gemini | Пояснення обробки сигналу `SIGTERM` процесом із `PID 1`, ролі `docker-init` та кодів завершення `137` і `143` |
| 7 | так | Gemini | Підказка щодо авторизації в `ghcr.io` через `--password-stdin` у Git Bash та пояснення невідтворюваності змінного тегу `demo` |
| Текст звіту | так | Gemini | Структурування таблиць звіту на основі власних виводів команд і перевірка відповідності бланку |
