/* =========================================================
   FAKE KERNEL
   ========================================================= */

const Kernel = {

    fs:
        JSON.parse(
            localStorage.getItem("catos-fs") || "null"
        ),

    processes: [],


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


    createProcess(name) {

        const process = {

            pid:
                Math.floor(
                    Math.random() * 9000
                ) + 1000,

            name,

            start:
                Date.now()

        };

        this.processes.push(process);

        return process;

    },


    killProcess(pid) {

        this.processes =
            this.processes.filter(
                p => p.pid !== pid
            );

    }

};


Kernel.init();


Kernel.createProcess(
    "CatOS Shell"
);

Kernel.createProcess(
    "Window Manager"
);

Kernel.createProcess(
    "Paw Service"
);
