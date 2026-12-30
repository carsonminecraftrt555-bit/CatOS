/* =========================================================
   CAT KERNEL 3.0 "WHISKER"
   The kernel owns the process table, scheduler, memory
   accounting, the syscall gate, /proc and the kernel log.
   It is still a simulation running inside a browser, but it
   behaves like a small Unix-style kernel instead of a list
   of random PIDs.
========================================================= */

const KERNEL_BUILD = "3.0.0-whisker";


const KERNEL_SYSCALL_TABLE = [
    ["read", 0], ["write", 1], ["open", 2], ["close", 3],
    ["stat", 4], ["fstat", 5], ["lstat", 6], ["poll", 7],
    ["lseek", 8], ["mmap", 9], ["mprotect", 10], ["munmap", 11],
    ["brk", 12], ["rt_sigaction", 13], ["rt_sigprocmask", 14],
    ["rt_sigreturn", 15], ["ioctl", 16], ["pread64", 17],
    ["pwrite64", 18], ["readv", 19], ["writev", 20], ["access", 21],
    ["pipe", 22], ["select", 23], ["sched_yield", 24], ["mremap", 25],
    ["msync", 26], ["mincore", 27], ["madvise", 28], ["dup", 32],
    ["dup2", 33], ["nanosleep", 35], ["getpid", 39], ["socket", 41],
    ["connect", 42], ["accept", 43], ["sendto", 44], ["recvfrom", 45],
    ["sendmsg", 46], ["recvmsg", 47], ["shutdown", 48], ["bind", 49],
    ["listen", 50], ["clone", 56], ["fork", 57], ["vfork", 58],
    ["execve", 59], ["exit", 60], ["wait4", 61], ["kill", 62],
    ["uname", 63], ["fcntl", 72], ["flock", 73], ["fsync", 74],
    ["getcwd", 79], ["chdir", 80], ["rename", 82], ["mkdir", 83],
    ["rmdir", 84], ["creat", 85], ["link", 86], ["unlink", 87],
    ["readlink", 89], ["chmod", 90], ["fchmod", 91], ["chown", 92],
    ["getuid", 102], ["getgid", 104], ["setuid", 105], ["setgid", 106],
    ["geteuid", 107], ["getegid", 108], ["setpgid", 109], ["getppid", 110],
    ["getpgrp", 111], ["setsid", 112], ["getpriority", 140],
    ["setpriority", 141], ["prctl", 157], ["arch_prctl", 158],
    ["gettid", 186], ["futex", 202], ["sched_setaffinity", 203],
    ["getdents64", 217], ["set_tid_address", 218], ["clock_gettime", 228],
    ["clock_getres", 229], ["exit_group", 231], ["openat", 257],
    ["mkdirat", 258], ["newfstatat", 262], ["unlinkat", 263],
    ["renameat", 264], ["readlinkat", 267], ["pselect6", 270],
    ["seccomp", 317], ["getrandom", 318], ["statx", 332]
];


const KERNEL_SYSCALLS = {};

const KERNEL_SYSCALL_NAMES = {};

KERNEL_SYSCALL_TABLE.forEach(entry => {

    KERNEL_SYSCALLS[entry[0]] = entry[1];

    KERNEL_SYSCALL_NAMES[entry[1]] = entry[0];

});


const Kernel = {

    version: KERNEL_BUILD,

    arch: "x86_64",

    machine: "JavaScript VM",

    pageSize: 4096,

    totalMemKB: 4096 * 1024,

    kernelMemKB: 192 * 1024,

    tickMs: 250,

    bootTime: Date.now(),

    tickCount: 0,

    contextSwitches: 0,

    syscallCount: 0,

    nextPid: 1,

    clipboard: "",

    processes: [],

    logs: [],

    syscallStats: {},

    scheduler: {

        policy: "Weighted round-robin",

        quantumTicks: 4,

        currentPid: 1

    },


    fs:
        JSON.parse(
            localStorage.getItem("catos-fs") || "null"
        ),


    init() {

        if (!this.fs) {

            this.fs = {

                type: "folder",

                children: {

                    Documents: {

                        type: "folder",

                        children: {

                            "hello.txt": {

                                type: "file",

                                content:
                                    "meow system file"

                            }

                        }

                    },


                    Pictures: {

                        type: "folder",

                        children: {}

                    },


                    Downloads: {

                        type: "folder",

                        children: {}

                    },


                    Desktop: {

                        type: "folder",

                        children: {}

                    },


                    System: {

                        type: "folder",

                        children: {

                            "catos.ini": {

                                type: "file",

                                content:
                                    "CatOSVersion=3.0\nMode=Rogue"

                            }

                        }

                    },


                    Trash: {

                        type: "folder",

                        children: {}

                    }

                }

            };

        }

        this.saveFS();


        this.log(
            "info",
            "kernel",
            "Cat Kernel " + KERNEL_BUILD + " booting on " + this.arch + " (" + this.machine + ")"
        );

        this.log(
            "info",
            "mm",
            "Memory: 4096 MB RAM, 4 KB pages, 192 MB reserved for kernel"
        );

        this.log(
            "info",
            "sched",
            "Scheduler online: " + this.scheduler.policy + ", quantum " + this.scheduler.quantumTicks + " ticks"
        );

        this.log(
            "info",
            "vfs",
            "Mounted pawfs on /data (persistent localStorage backend)"
        );

        this.log(
            "info",
            "security",
            "LSM: catos-sandbox active (permission + bridge syscall mediation)"
        );


        if (!this._timer) {

            this._timer =
                setInterval(
                    () => this.scheduleTick(),
                    this.tickMs
                );

        }

    },


    saveFS() {

        localStorage.setItem(
            "catos-fs",
            JSON.stringify(this.fs)
        );

    },


    getFolder(path) {

        let node = this.fs;

        for (const part of path) {

            if (
                !node.children ||
                !node.children[part] ||
                node.children[part].type !== "folder"
            ) {

                return null;

            }

            node =
                node.children[part];

        }

        return node;

    },


    /* ---- kernel log (dmesg) ---- */

    log(level, source, message) {

        this.logs.push({

            t: Date.now(),

            uptime: this.uptime(),

            level: String(level || "info"),

            source: String(source || "kernel"),

            message: String(message || "")

        });


        if (this.logs.length > 400) {

            this.logs.splice(
                0,
                this.logs.length - 400
            );

        }

    },


    dmesg(limit = 80) {

        return this.logs.slice(-limit);

    },


    /* ---- process table ---- */

    _allocPid() {

        const pid = this.nextPid;

        this.nextPid++;

        return pid;

    },


    spawnKernelThread(name, memoryKB) {

        return this.createProcess(
            name,
            {

                kernelThread: true,

                ppid: 0,

                uid: 0,

                gid: 0,

                euid: 0,

                egid: 0,

                memoryKB: memoryKB || 2048,

                priority: 0,

                nice: -10,

                threads: 1,

                domain: "u:r:kernel:s0"

            }
        );

    },


    createProcess(name, options = {}) {

        const pid = this._allocPid();


        const memoryByType = {

            terminal: 42,

            web: 180,

            media: 128,

            paint: 72,

            text: 24,

            notepad: 24,

            calc: 18,

            fs: 32,

            settings: 30,

            task: 26,

            system: 22,

            sandboxapp: 64,

            ota: 28

        };


        const appType =
            options.type || "app";


        const kernelThread =
            options.kernelThread === true;


        const baseMemKB =
            options.memoryKB
                ? options.memoryKB
                : kernelThread
                    ? 2048
                    : (memoryByType[appType] || 28) * 1024;


        const uid =
            options.uid !== undefined
                ? options.uid
                : 1000;


        const process = {

            pid,

            ppid:
                options.ppid !== undefined
                    ? options.ppid
                    : kernelThread
                        ? 0
                        : 1,

            name:
                String(name || "unnamed"),

            appId:
                options.appId || null,

            type:
                kernelThread
                    ? "kernel"
                    : options.sandboxed
                        ? "sandboxed"
                        : "native",

            uid,

            gid:
                options.gid !== undefined
                    ? options.gid
                    : uid,

            euid:
                options.euid !== undefined
                    ? options.euid
                    : uid,

            egid:
                options.egid !== undefined
                    ? options.egid
                    : uid,

            state:
                kernelThread
                    ? "sleeping"
                    : "running",

            priority:
                options.priority !== undefined
                    ? options.priority
                    : kernelThread
                        ? 0
                        : 20,

            nice:
                options.nice !== undefined
                    ? options.nice
                    : kernelThread
                        ? -10
                        : 0,

            threads:
                options.threads ||
                (
                    kernelThread
                        ? 1
                        : appType === "web"
                            ? 4
                            : appType === "media"
                                ? 3
                                : 1
                ),

            memoryKB:
                Math.round(baseMemKB),

            rssKB:
                Math.round(
                    baseMemKB *
                    (kernelThread ? 0.92 : 0.66)
                ),

            cpuTicks: 0,

            cpuPercent: 0,

            start: Date.now(),

            lastActive: Date.now(),

            exitCode: null,

            kernelThread,

            sandboxed:
                options.sandboxed === true,

            domain:
                options.domain ||
                (
                    kernelThread
                        ? "u:r:kernel:s0"
                        : options.sandboxed
                            ? "u:r:untrusted_app:s0"
                            : "u:r:system_app:s0"
                ),

            caps:
                options.caps ||
                (
                    kernelThread
                        ? ["cap_sys_admin", "cap_sys_nice"]
                        : options.sandboxed
                            ? []
                            : ["cap_dac_override"]
                ),

            syscalls: {},

            signals: 0

        };


        this.processes.push(process);


        if (!kernelThread) {

            this.contextSwitches++;


            this.log(
                "info",
                "sched",
                "exec " +
                process.name +
                " -> pid " +
                process.pid +
                " uid " +
                process.uid +
                " domain " +
                process.domain
            );

        }


        return process;

    },


    touchProcess(pid) {

        const proc =
            this.processes.find(
                p => p.pid === pid
            );


        if (proc) {

            proc.lastActive = Date.now();

        }

    },


    elevateProcess(pid, euid = 0) {

        const proc =
            this.processes.find(
                p => p.pid === pid
            );


        if (!proc) {

            return false;

        }


        proc.euid = euid;

        proc.egid = euid;


        if (euid === 0) {

            proc.domain = "u:r:su:s0";


            if (!proc.caps.includes("cap_dac_override")) {

                proc.caps.push("cap_dac_override");

            }


            this.log(
                "notice",
                "security",
                "pid " +
                proc.pid +
                " (" +
                proc.name +
                ") elevated to uid 0 via Superkitty"
            );

        } else {

            proc.domain = proc.sandboxed
                ? "u:r:untrusted_app:s0"
                : "u:r:system_app:s0";

        }


        return true;

    },


    killProcess(pid, signal = "SIGKILL") {

        const index =
            this.processes.findIndex(
                p => p.pid === pid
            );


        if (index === -1) {

            return false;

        }


        const proc =
            this.processes[index];


        if (proc.kernelThread) {

            this.log(
                "warn",
                "sched",
                "refused to kill kernel thread pid " + pid
            );

            return false;

        }


        this.processes.splice(
            index,
            1
        );

        this.contextSwitches++;


        this.log(
            "notice",
            "sched",
            "pid " +
            pid +
            " (" +
            proc.name +
            ") exited via " +
            signal
        );


        if (
            this.scheduler.currentPid ===
            pid
        ) {

            this.scheduler.currentPid = 1;

        }


        return true;

    },


    /* ---- scheduler tick: fair-share CPU accounting ---- */

    scheduleTick() {

        this.tickCount++;


        const runnable =
            this.processes.filter(
                p =>
                    p.state === "running" &&
                    !p.kernelThread
            );


        if (!runnable.length) {

            this.scheduler.currentPid = 1;

            return;

        }


        const now = Date.now();

        let totalWeight = 0;


        const weights =
            runnable.map(p => {

                let weight =
                    Math.max(1, 100 - p.nice);


                if (now - p.lastActive < 5000) {

                    weight *= 1.35;

                }


                totalWeight += weight;

                return weight;

            });


        runnable.forEach((p, i) => {

            const wave =
                Math.abs(
                    Math.sin(
                        (this.tickCount + p.pid * 3) * 0.9
                    )
                );


            const target =
                (100 * weights[i] / totalWeight) *
                (0.72 + 0.28 * wave);


            p.cpuPercent =
                Math.round(
                    (p.cpuPercent * 0.55 + target * 0.45) *
                    10
                ) / 10;


            p.cpuTicks++;


            if (
                this.tickCount % this.scheduler.quantumTicks === 0 &&
                i === (
                    Math.floor(
                        this.tickCount /
                        this.scheduler.quantumTicks
                    ) % runnable.length
                )
            ) {

                this.scheduler.currentPid = p.pid;

                this.contextSwitches++;

            }

        });


        this.processes.forEach(p => {

            if (
                p.state !== "running" ||
                p.kernelThread
            ) {

                p.cpuPercent = 0;

            }

        });

    },


    /* ---- time / load / memory ---- */

    uptime() {

        return (
            Date.now() - this.bootTime
        ) / 1000;

    },


    loadAverage() {

        const running =
            this.processes.filter(
                p =>
                    p.state === "running" &&
                    !p.kernelThread
            ).length;


        const base =
            Math.max(
                0.05,
                0.12 + running * 0.31
            );


        const wobble =
            (offset) =>
                Math.max(
                    0,
                    base +
                    Math.sin(
                        this.tickCount / 9 + offset
                    ) * 0.04
                );


        return [
            wobble(0),
            wobble(1.3),
            wobble(2.6)
        ];

    },


    memoryStats() {

        const processesKB =
            this.processes.reduce(
                (sum, p) => sum + p.memoryKB,
                0
            );


        const kernelKB =
            this.kernelMemKB +
            (Math.floor(this.tickCount / 8) % 32) * this.pageSize;


        const usedKB =
            Math.min(
                this.totalMemKB,
                kernelKB + processesKB
            );


        const remaining =
            this.totalMemKB - usedKB;


        const cachedKB =
            Math.round(remaining * 0.18);


        const freeKB =
            remaining - cachedKB;


        return {

            totalKB:
                this.totalMemKB,

            usedKB,

            freeKB,

            availableKB:
                freeKB + cachedKB,

            cachedKB,

            kernelKB,

            processesKB,

            pageSize:
                this.pageSize,

            totalPages:
                Math.floor(
                    this.totalMemKB /
                    this.pageSize
                ),

            usedPages:
                Math.ceil(
                    usedKB /
                    this.pageSize
                )

        };

    },


    processList() {

        return this.processes
            .slice()
            .sort(
                (a, b) =>
                    a.pid - b.pid
            );

    },


    stateCode(state) {

        return {

            running: "R",

            sleeping: "S",

            stopped: "T",

            zombie: "Z"

        }[state] || "?";

    },


    procLine(proc) {

        const memMB =
            (proc.memoryKB / 1024).toFixed(1);


        const cpu =
            proc.cpuPercent.toFixed(1);


        const time =
            (
                proc.cpuTicks *
                this.tickMs /
                1000
            ).toFixed(1);


        return [
            proc.name.padEnd(18, " "),
            String(proc.pid).padStart(4, " "),
            String(proc.uid).padStart(5, " "),
            (proc.stateCode(proc.state) + " " + proc.state).padEnd(10, " "),
            (cpu + "%").padStart(6, " "),
            (memMB + "M").padStart(7, " "),
            (time + "s").padStart(6, " "),
            proc.domain
        ].join(" ");

    },


    /* ---- syscall gate (with audit counters) ---- */

    syscall(pid, call, args = {}) {

        const proc =
            this.processes.find(
                p => p.pid === pid
            );


        if (!proc) {

            return {

                ok: false,

                errno: -3,

                error: "ESRCH",

                value: null

            };

        }


        let nr;

        let name;


        if (typeof call === "number") {

            nr = call;

            name =
                KERNEL_SYSCALL_NAMES[nr] ||
                ("sys_" + nr);

        } else {

            name = String(call);

            nr = KERNEL_SYSCALLS[name];

        }


        let ok = true;

        let errno = 0;

        let error = "";

        let value = 0;


        if (nr === undefined) {

            ok = false;

            errno = -38;

            error = "ENOSYS";

            nr = -1;

        } else {

            switch (name) {

                case "getpid":

                case "gettid":

                    value = proc.pid;

                    break;


                case "getppid":

                    value = proc.ppid;

                    break;


                case "getuid":

                    value = proc.uid;

                    break;


                case "geteuid":

                    value = proc.euid;

                    break;


                case "getgid":

                    value = proc.gid;

                    break;


                case "getegid":

                    value = proc.egid;

                    break;


                case "getpriority":

                    value = proc.priority;

                    break;


                case "uname":

                    value = {

                        sysname: "CatOS",

                        nodename: "catos",

                        release: KERNEL_BUILD,

                        version: "#1 SMP PREEMPT_DYNAMIC CatOS",

                        machine: this.arch

                    };

                    break;


                case "clock_gettime":

                case "gettimeofday":

                    value = Date.now();

                    break;


                case "getrandom":

                    value =
                        Math.floor(
                            Math.random() * 2147483646
                        ) + 1;

                    break;


                case "kill":

                    ok = false;

                    errno = -1;

                    error = "EPERM";

                    break;


                case "socket":

                case "connect":

                case "accept":

                case "bind":

                case "listen":

                    ok = false;

                    errno =
                        proc.sandboxed
                            ? -101
                            : -13;

                    error =
                        proc.sandboxed
                            ? "ENETUNREACH"
                            : "EACCES";

                    break;


                default:

                    value = 0;

                    break;

            }

        }


        proc.syscalls[name] =
            (proc.syscalls[name] || 0) + 1;

        this.syscallStats[name] =
            (this.syscallStats[name] || 0) + 1;

        this.syscallCount++;


        return errno
            ? {

                ok: false,

                errno,

                error,

                value: null,

                syscall: name,

                nr

            }
            : {

                ok: true,

                errno: 0,

                error: "",

                value,

                syscall: name,

                nr

            };

    },


    /* ---- /proc virtual filesystem ---- */

    listProc() {

        return ["cpuinfo", "meminfo", "version", "uptime", "loadavg", "stat", "mounts", "cmdline", "processes"];

    },


    readProc(path) {

        const clean =
            String(path || "")
                .replace(/^\/?proc\/?/, "")
                .replace(/\/+$/, "");


        if (!clean) {

            return this.listProc().join("  ") + "\n";

        }


        if (clean === "version") {

            return (
                "CatOS version " +
                KERNEL_BUILD +
                " (cat@catos) #1 SMP PREEMPT_DYNAMIC " +
                new Date(this.bootTime).toUTCString() +
                " " +
                this.arch +
                "\n"
            );

        }


        if (clean === "uptime") {

            const up = this.uptime();


            return (
                up.toFixed(2) +
                " " +
                (up * 0.91).toFixed(2) +
                "\n"
            );

        }


        if (clean === "meminfo") {

            const m = this.memoryStats();


            return [

                "MemTotal:       " + String(m.totalKB).padStart(8, " ") + " kB",

                "MemFree:        " + String(m.freeKB).padStart(8, " ") + " kB",

                "MemAvailable:   " + String(m.availableKB).padStart(8, " ") + " kB",

                "Buffers:        " + String(0).padStart(8, " ") + " kB",

                "Cached:         " + String(m.cachedKB).padStart(8, " ") + " kB",

                "KernelReserved: " + String(m.kernelKB).padStart(8, " ") + " kB",

                "Processes:      " + String(m.processesKB).padStart(8, " ") + " kB",

                "SwapTotal:      " + String(0).padStart(8, " ") + " kB",

                "SwapFree:       " + String(0).padStart(8, " ") + " kB",

                "PageSize:       " + String(m.pageSize).padStart(8, " ") + " B"

            ].join("\n") + "\n";

        }


        if (clean === "cpuinfo") {

            return [0, 1, 2, 3].map(i => [

                "processor\t: " + i,

                "vendor_id\t: CatCore",

                "model name\t: Cat Core i9-9000K (JavaScript VMM)",

                "cpu MHz\t\t: " + (3600 + i * 100).toFixed(3),

                "cache size\t: 8192 KB",

                "physical id\t: 0",

                "core id\t\t: " + i,

                "flags\t\t: fpu vme de pse tsc msr pae mce cx8 apic sep mtrr pge mca cmov pat pse36 clflush mmx fxsr sse sse2 ss ht syscall nx lm paw virt"

            ].join("\n")).join("\n\n") + "\n";

        }


        if (clean === "loadavg") {

            const l = this.loadAverage();

            const running =
                this.processes.filter(
                    p =>
                        p.state === "running" &&
                        !p.kernelThread
                ).length;


            return (
                l[0].toFixed(2) +
                " " +
                l[1].toFixed(2) +
                " " +
                l[2].toFixed(2) +
                " " +
                running +
                "/" +
                this.processes.length +
                " " +
                (this.nextPid - 1) +
                "\n"
            );

        }


        if (clean === "stat") {

            const total = this.totalMemKB;

            const m = this.memoryStats();

            const userTicks =
                this.processes.reduce(
                    (s, p) => s + p.cpuTicks,
                    0
                );


            const idleTicks =
                Math.max(0, this.tickCount * 4 - userTicks);


            return [

                "cpu  " + (userTicks * 25) + " 0 " + (userTicks * 11) + " " + (idleTicks * 25) + " 0 0 0 0 0 0",

                "cpu0 " + (userTicks * 8) + " 0 " + (userTicks * 3) + " " + (idleTicks * 8) + " 0 0 0 0 0 0",

                "intr " + (this.tickCount * 17),

                "ctxt " + this.contextSwitches,

                "btime " + Math.floor(this.bootTime / 1000),

                "processes " + (this.nextPid - 1),

                "procs_running " + this.processes.filter(p => p.state === "running" && !p.kernelThread).length,

                "procs_blocked 0",

                "MemTotal " + total + " kB",

                "MemFree " + m.freeKB + " kB"

            ].join("\n") + "\n";

        }


        if (clean === "mounts") {

            return [

                "pawfs / pawfs rw,relatime 0 0",

                "proc /proc proc ro,nosuid,nodev,noexec 0 0",

                "sysfs /sys sysfs ro,nosuid,nodev,noexec 0 0",

                "tmpfs /tmp tmpfs rw,nosuid,nodev 0 0",

                "seccompfs /sys/kernel/seccomp seccompfs ro 0 0"

            ].join("\n") + "\n";

        }


        if (clean === "cmdline") {

            return (
                "BOOT_IMAGE=/pawfs/cat-kernel-" +
                KERNEL_BUILD +
                " root=/dev/pawfs ro quiet splash paw.init=catos\n"
            );

        }


        if (clean === "processes") {

            return [

                ["NAME", "PID", "UID", "STATE", "%CPU", "MEM", "TIME", "DOMAIN"].map((h, i) => h.padEnd([18, 4, 5, 10, 6, 7, 6, 0][i], " ")).join(" ").trim(),

                ...this.processList().map(p => this.procLine(p))

            ].join("\n") + "\n";

        }


        if (clean === "sys/kernel/hostname") {

            return "catos\n";

        }


        if (clean === "sys/kernel/osrelease") {

            return KERNEL_BUILD + "\n";

        }


        const match =
            clean.match(/^(\d+)(?:\/(status|cmdline|stat))?$/);


        if (match) {

            const proc =
                this.processes.find(
                    p => p.pid === Number(match[1])
                );


            if (!proc) {

                return null;

            }


            const leaf = match[2] || "status";


            if (leaf === "cmdline") {

                return proc.name.replace(/ /g, "\0") + "\0";

            }


            if (leaf === "stat") {

                return (
                    proc.pid +
                    " (" +
                    proc.name +
                    ") " +
                    this.stateCode(proc.state) +
                    " " +
                    proc.ppid +
                    " " +
                    proc.pid +
                    " 0 0 0 0 0 0 0 0 0 0 0 0 " +
                    proc.priority +
                    " " +
                    proc.nice +
                    " " +
                    proc.threads +
                    " 0 " +
                    proc.start +
                    " " +
                    proc.memoryKB +
                    " " +
                    proc.rssKB +
                    "\n"
                );

            }


            return [

                "Name:\t" + proc.name,

                "Umask:\t0022",

                "State:\t" + this.stateCode(proc.state) + " (" + proc.state + ")",

                "Tgid:\t" + proc.pid,

                "Pid:\t" + proc.pid,

                "PPid:\t" + proc.ppid,

                "Uid:\t" + proc.uid + "\t" + proc.euid + "\t" + proc.uid + "\t" + proc.uid,

                "Gid:\t" + proc.gid + "\t" + proc.egid + "\t" + proc.gid + "\t" + proc.gid,

                "Threads:\t" + proc.threads,

                "VmSize:\t" + proc.memoryKB + " kB",

                "VmRSS:\t" + proc.rssKB + " kB",

                "Cpus_allowed:\t0-3",

                "Cpus_allowed_list:\t0-3",

                "Seccomp:\t" + (proc.sandboxed ? 2 : 0),

                "CapEff:\t" + (proc.euid === 0 ? "000001ffffffffff" : "0000000000000000"),

                "Context:\t" + proc.domain,

                "Syscalls:\t" + Object.keys(proc.syscalls).length + " unique"

            ].join("\n") + "\n";

        }


        return null;

    }

};


Kernel.init();


Kernel.spawnKernelThread("cat-init", 2048);

Kernel.spawnKernelThread("paw-scheduler", 1024);

Kernel.spawnKernelThread("paw-wm", 4096);

Kernel.spawnKernelThread("paw-service", 2048);

Kernel.spawnKernelThread("catotad", 1536);


