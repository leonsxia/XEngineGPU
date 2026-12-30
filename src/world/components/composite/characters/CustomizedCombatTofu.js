import { Logger } from '../../../systems/Logger';
import { Tofu } from '../../Models';
import { createBoundingBox, createTofuPushingOBBBox } from '../../physics/collisionHelper';
import { TOFU_AIM_LAYER, TOFU_FOCUS_LAYER, WEAPONS } from '../../utils/constants';

const DEBUG = false;

class CustomizedCombatTofu extends Tofu {

    isCustomizedCombatTofu = true;

    weaponActionMapping = {};
    currentActionType;
    weapons = [];

    boundingBoxMap = new Map();
    pushingBoxMap = new Map();

    onDisposed = [];

    #logger = new Logger(DEBUG, 'CustomizedCombatTofu');

    constructor(specs) {

        super(specs);

        const { weaponActionMapping = {}, initialWeaponType, weapons = [] } = specs;
        const { createDefaultBoundingObjects = true } = specs;

        this.weaponActionMapping = weaponActionMapping;
        this.weapons = weapons;

        if (!createDefaultBoundingObjects) {

            this.createBoundingBoxes();
            this.switchBoundingBox(initialWeaponType, this.weaponActionMapping[initialWeaponType].idle.nick);

            this.createPushingBoxes();
            this.switchPushingBox(initialWeaponType);

        }

    }

    trackResources() {

        super.trackResources();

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

    switchHelperComponents() {

        this.#logger.func = 'switchHelperComponents';

        const action = this.currentAction;
        const weaponType = this.armedWeapon ? this.armedWeapon.weaponType : WEAPONS.NONE;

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
        this.onDisposed.length = 0;
        super.destroy();

    }

}

export { CustomizedCombatTofu };