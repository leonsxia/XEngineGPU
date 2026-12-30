class WeaponActionMapping {

    name;

    idle;
    walk;
    run;
    rotate;
    aim;
    shoot;
    attack;
    hurt;
    die;

    ignoreBoundingBox = false;
    idleBoundingBoxSize;
    walkBoundingBoxSize;
    runBoundingBoxSize;
    attackBoundingBoxSize;

    ignorePushingBox = false;
    pushingBoxSize;

    constructor(specs) {

        const { name } = specs;
        const { idle, walk, run, rotate, aim, shoot, attack, hurt, die } = specs;
        const { ignoreBoundingBox = false, idleBoundingBoxSize, walkBoundingBoxSize, runBoundingBoxSize, attackBoundingBoxSize } = specs;
        const { ignorePushingBox = false, pushingBoxSize } = specs;

        this.name = name;
        this.idle = idle;
        this.walk = walk;
        this.run = run;
        this.rotate = rotate;
        this.aim = aim;
        this.shoot = shoot;
        this.attack = attack;
        this.hurt = hurt;
        this.die = die;

        this.ignoreBoundingBox = ignoreBoundingBox;
        this.idleBoundingBoxSize = idleBoundingBoxSize;
        this.walkBoundingBoxSize = walkBoundingBoxSize;
        this.runBoundingBoxSize = runBoundingBoxSize;
        this.attackBoundingBoxSize = attackBoundingBoxSize;

        this.ignorePushingBox = ignorePushingBox;
        this.pushingBoxSize = pushingBoxSize;

    }

}

export { WeaponActionMapping };