import { GLOBALS } from '../../../systems/globals';
import { Logger } from '../../../systems/Logger';
import { CollisionBox, Tofu } from '../../Models';
import { createBoundingBox, createTofuPushingOBBBox } from '../../physics/collisionHelper';
import { PHYSICS_TYPES, TOFU_AIM_LAYER, TOFU_FOCUS_LAYER, WEAPONS } from '../../utils/constants';

const DEBUG = false;

class CustomizedCombatTofu extends Tofu {

    isCustomizedCombatTofu = true;

    weaponActionMapping = {};
    currentActionType;
    weapons = [];

    collisionBoxMap = new Map();
    boundingBoxMap = new Map();
    pushingBoxMap = new Map();

    onBeforeCollisionBoxChanged = [];
    onCollisionBoxChanged = [];
    onDisposed = [];

    #logger = new Logger(DEBUG, 'CustomizedCombatTofu');

    constructor(specs) {

        super(specs);

        let enableCollision = GLOBALS.CURRENT_PHYSICS === PHYSICS_TYPES.SIMPLE ? (specs.enableCollision ?? true) : false;
        const { weaponActionMapping = {}, initialWeaponType, weapons = [] } = specs;
        const { createDefaultBoundingObjects = true } = specs;

        this.weaponActionMapping = weaponActionMapping;
        this.weapons = weapons;

        if (enableCollision) {
            
            this.createCollisionBoxes();
            this.switchCollisionBox(initialWeaponType, this.weaponActionMapping[initialWeaponType].idle.nick, false);
            this.showCollisionBox(false);

        }

        if (!createDefaultBoundingObjects) {

            this.createBoundingBoxes();
            this.switchBoundingBox(initialWeaponType, this.weaponActionMapping[initialWeaponType].idle.nick);

            this.createPushingBoxes();
            this.switchPushingBox(initialWeaponType);

        }

    }

    trackResources() {

        super.trackResources();

        for (const mapping of this.collisionBoxMap.values()) {

            const cboxes = mapping.values();

            for (const cbox of cboxes) {

                this.track(cbox.group);

                for (let j = 0, jl = cbox.walls.length; j < jl; j++) {

                    const wall = cbox.walls[j];
                    this.track(wall.leftArrow);
                    this.track(wall.rightArrow);

                }

            }

        }

        for (const mapping of this.boundingBoxMap.values()) {

            const bboxes = mapping.values();

            for (const bbox of bboxes) {

                const { boundingBox, boundingBoxWire } = bbox;
                this.track(boundingBox);
                this.track(boundingBoxWire);

            }

        }

        for (const pushingBox of this.pushingBoxMap.values()) {

            this.track(pushingBox);

        }

    }

    get currentAction() {

        let action;

        if (this.attacking && !this.hurting) {

            action = this.currentActionType.aim.nick;

        } else if (this.isForward || this.isBackward || this.isRotating) {

            if (this.isAccelerating && !this.isRotating) {

                action = this.currentActionType.run.nick;

            } else {

                action = this.currentActionType.walk.nick;

            }

        } else {

            action = this.currentActionType.idle.nick;

        }

        return action;

    }

    createPushingBoxes() {

        const weaponTypes = Object.keys(this.weaponActionMapping);

        for (let i = 0, il = weaponTypes.length; i < il; i++) {

            const weaponType = weaponTypes[i];
            const typeMapping = this.weaponActionMapping[weaponType];
            const { ignorePushingBox, pushingBoxSize } = typeMapping;

            if (ignorePushingBox) continue;

            const pushingBoxSpecs = {
                height: pushingBoxSize.height, depth: pushingBoxSize.depth, show: false
            }

            this.pushingBoxMap.set(weaponType, createTofuPushingOBBBox(pushingBoxSpecs));

        }

    }

    switchPushingBox(weaponType) {

        if (this.pushingBoxMap.size === 0) return;

        const pushingBox = this.pushingBoxMap.get(weaponType);

        this.group.remove(this.pushingOBBBoxMesh);
        this.group.add(pushingBox); 
        this.pushingOBBBoxMesh = pushingBox;

    }

    createBoundingBoxes() {

        const weaponTypes = Object.keys(this.weaponActionMapping);
        
        for (let i = 0, il = weaponTypes.length; i < il; i++) {

            const weaponType = weaponTypes[i];
            const typeMapping = this.weaponActionMapping[weaponType];
            const {
                ignoreBoundingBox,
                idleBoundingBoxSize, walkBoundingBoxSize, runBoundingBoxSize, attackBoundingBoxSize
            } = typeMapping;

            if (ignoreBoundingBox) continue;

            const bboxes = new Map();

            const setBBox = (size, nick) => {

                if (!size) return;

                const { width, depth, height } = size;
                const specs = { width, depth, height, showBB: false, showBBW: false, name: `${typeMapping.name}_${nick}` };
                bboxes.set(nick, createBoundingBox(specs));

            };

            setBBox(idleBoundingBoxSize, typeMapping.idle.nick);
            setBBox(walkBoundingBoxSize, typeMapping.walk.nick);
            setBBox(runBoundingBoxSize, typeMapping.run.nick);
            setBBox(attackBoundingBoxSize, typeMapping.aim.nick);

            this.boundingBoxMap.set(weaponType, bboxes);

        }

        this.setAllBoundingBoxLayers(true);

    }

    setAllBoundingBoxLayers(enable) {

        for (const mapping of this.boundingBoxMap.values()) {

            const bboxes = mapping.values();

            for (const bb of bboxes) {

                if (enable) {

                    bb.boundingBox.layers.enable(TOFU_AIM_LAYER);
                    bb.boundingBox.layers.enable(TOFU_FOCUS_LAYER);

                } else {

                    bb.boundingBox.layers.disable(TOFU_AIM_LAYER);
                    bb.boundingBox.layers.disable(TOFU_FOCUS_LAYER);

                }

            }

        }

    }

    switchBoundingBox(weaponType, action) {

        if (this.boundingBoxMap.size === 0) return;

        const { boundingBox, boundingBoxWire } = this.boundingBoxMap.get(weaponType).get(action);

        this.group.remove(this.boundingBoxMesh, this.boundingBoxWireMesh);
        this.group.add(boundingBox, boundingBoxWire);
        this.boundingBoxMesh = boundingBox;
        this.boundingBoxWireMesh = boundingBoxWire;

    }

    createCollisionBoxes() {

        const weaponTypes = Object.keys(this.weaponActionMapping);
        
        for (let i = 0, il = weaponTypes.length; i < il; i++) {

            const weaponType = weaponTypes[i];
            const typeMapping = this.weaponActionMapping[weaponType];
            const {
                name, ignoreCollisionBox,
                idleCollisionSize, walkCollisionSize, runCollisionSize, attackCollisionSize
            } = typeMapping;

            if (ignoreCollisionBox) continue;

            const cboxes = new Map();

            const setCBox = (size, nick) => {

                if (!size) return;

                const { width, depth, height } = size;
                const specs = {
                    name: `${this.name}-${name}-${nick}-cBox`,
                    width, depth, height,
                    enableWallOBBs: true, showArrow: false,
                    ignoreFaces: [4, 5]
                }
                const box = new CollisionBox(specs);
                cboxes.set(nick, box);

                // for SimplyPhysics self-check
                box.father = this;
                
            }

            setCBox(idleCollisionSize, typeMapping.idle.nick);
            setCBox(walkCollisionSize, typeMapping.walk.nick);
            setCBox(runCollisionSize, typeMapping.run.nick);
            setCBox(attackCollisionSize, typeMapping.aim.nick);

            this.collisionBoxMap.set(weaponType, cboxes);

        }
        
    }

    switchCollisionBox(weaponType, action, forceEvent = true) {

        if (this.collisionBoxMap.size === 0) return;

        if (forceEvent) this.doBeforeCollisionBoxChangedEvents();

        const cbox = this.collisionBoxMap.get(weaponType).get(action);

        this.walls.length = 0;
        this.walls.push(...cbox.walls);

        if (this.collisionBox) {

            this.group.remove(this.collisionBox.group);

        }

        this.group.add(cbox.group);
        this.collisionBox = cbox;        

        if (forceEvent) this.doCollisionBoxChangedEvents();

    }

    doBeforeCollisionBoxChangedEvents() {

        for (let i = 0, il = this.onBeforeCollisionBoxChanged.length; i < il; i++) {

            const event = this.onBeforeCollisionBoxChanged[i];
            event(this);

        }

    }

    doCollisionBoxChangedEvents() {

        for (let i = 0, il = this.onCollisionBoxChanged.length; i < il; i++) {

            const event = this.onCollisionBoxChanged[i];
            event(this);

        }

    }

    showBB(show) {

        this._showBB = show;

        for (const mapping of this.boundingBoxMap.values()) {

            const bboxes = mapping.values();

            for (const bb of bboxes) {

                bb.boundingBox.visible = show;
                this.enablePickLayers(bb.boundingBox);

            }

        }

    }

    showBBW(show) {

        this._showBBW = show;

        for (const mapping of this.boundingBoxMap.values()) {

            const bboxes = mapping.values();

            for (const bb of bboxes) {

                bb.boundingBoxWire.visible = show;

            }

        }

    }

    showPushingBox(show) {

        this._showPushingBox = show;

        for (const pushBox of this.pushingBoxMap.values()) {

            pushBox.visible = show;
            this.enablePickLayers(pushBox);

        }

    }

    showCollisionBox(show) {

        for (const mapping of this.collisionBoxMap.values()) {

            const cboxes = mapping.values();

            for (const cbox of cboxes) {

                cbox.group.children.forEach(p => p.visible = show);
                this.enablePickLayers(...cbox.group.children);

            }

        }

    }

    showCollisionBoxArrows(show) {

        this._showCBoxArrows = show;

        for (const mapping of this.collisionBoxMap.values()) {

            const cboxes = mapping.values();

            for (const cbox of cboxes) {

                for (let i = 0, il = cbox.walls.length; i < il; i++) {

                    const wall = cbox.walls[i];
                    if (wall.leftRay) wall.leftArrow.visible = show;
                    if (wall.rightRay) wall.rightArrow.visible = show;

                }

            }

        }

    }

    switchHelperComponents(forceEvent = true) {

        this.#logger.func = 'switchHelperComponents';

        const action = this.currentAction;
        const weaponType = this.armedWeapon ? this.armedWeapon.weaponType : WEAPONS.NONE;

        this.switchCollisionBox(weaponType, action, forceEvent);
        this.switchBoundingBox(weaponType, action);
        this.switchPushingBox(weaponType);

        // this is a must call !!!
        // due to this lost of obb update will call wrong obb from boundingBoxMesh of last state
        // must ensure the current boundingBoxMesh obb is up to date
        // otherwise it will have misplaced height when on obstacle tops and change state
        this.updateAccessories();

    }

    doDisposedEvents() {

        for (let i = 0, il = this.onDisposed.length; i < il; i++) {

            const event = this.onDisposed[i];
            event(this);

        }

    }

    destroy() {

        this.doDisposedEvents();
        this.onBeforeCollisionBoxChanged.length = 0;
        this.onCollisionBoxChanged.length = 0;
        this.onDisposed.length = 0;
        super.destroy();

    }

}

export { CustomizedCombatTofu };