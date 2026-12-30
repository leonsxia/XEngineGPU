import { createCollisionTrianglePlane, createCollisionPlaneFree } from '../../physics/collisionHelper';
import { InWallObjectBase } from './InWallObjectBase';
import { yankeesBlue, basic } from '../../basic/colorBase';
import { TOFU_RAY_LAYER } from '../../utils/constants';

class Slope extends InWallObjectBase {

    isSlope = true;

    _width = 1;
    _height = 1;
    _depth = 1;
    _slopeHeight = Math.sqrt(this._depth * this._depth + this._height * this._height);

    box;
    bottomBoxBuffer;
    topBoxBuffer;

    slope;
    topPlane;
    leftFace;
    rightFace;
    backFace;
    bottomFace;

    constructor(specs) {

        super(specs);

        const { name } = specs;
        const { backMap, leftMap, rightMap, slopeMap, bottomMap } = specs;
        const { backNormal, leftNormal, rightNormal, slopeNormal, bottomNormal } = specs;
        const { backArm, leftArm, rightArm, slopeArm, bottomArm } = specs;
        const { receiveShadow = true, castShadow = true } = specs;
        const { scale = [1, 1, 1] } = specs;

        this._scale = new Array(...scale);

        const slopeSpecs = this.makePlaneConfig({ width: this._width, height: this._slopeHeight, color: yankeesBlue, map: slopeMap, normalMap: slopeNormal, armMap: slopeArm });        
        const leftSpecs = this.makePlaneConfig({ width: this._depth, height: this._height, leftHanded: true, color: basic, map: leftMap, normalMap: leftNormal, armMap: leftArm });
        const rightSpecs = this.makePlaneConfig({ width: this._depth, height: this._height, leftHanded: false, color: basic, map: rightMap, normalMap: rightNormal, armMap: rightArm });
        const backSpecs = this.makePlaneConfig({ width: this._width, height: this._height, color: basic, map: backMap, normalMap: backNormal, armMap: backArm });
        const bottomSpecs = this.makePlaneConfig({ width: this._width, height: this._depth, color: yankeesBlue, map: bottomMap, normalMap: bottomNormal, armMap: bottomArm });

        const createWallFunction = createCollisionPlaneFree;                
        this.slope = createWallFunction(slopeSpecs, `${name}_slope`, [0, 0, 0], [0, 0, 0], receiveShadow, castShadow);
        this.leftFace = createCollisionTrianglePlane(leftSpecs, `${name}_left`, [0, 0, 0], Math.PI * .5, receiveShadow, castShadow);
        this.rightFace = createCollisionTrianglePlane(rightSpecs, `${name}_right`, [0, 0, 0], - Math.PI * .5, receiveShadow, castShadow);
        this.backFace = createWallFunction(backSpecs, `${name}_back`, [0, 0, 0], [0, Math.PI, 0], receiveShadow, castShadow);
        
        this.slope.mesh.layers.enable(TOFU_RAY_LAYER);

        this.bottomFace = createWallFunction(bottomSpecs, `${name}_bottom`, [0, 0, 0], [Math.PI * .5, 0, 0], receiveShadow, true, false);
        this.bottoms = [this.bottomFace];

        const { needUpdate = true } = specs;
        if (needUpdate) {

            this.update();

        }

        this.walls.push(this.leftFace, this.rightFace, this.backFace);

        this.group.add(
            this.slope.mesh,
            this.leftFace.mesh,
            this.rightFace.mesh,
            this.backFace.mesh,
            this.bottomFace.mesh
        );

        this.setPickLayers();

    }

    async init() {

        await Promise.all([
            this.slope.init(),
            this.leftFace.init(),
            this.rightFace.init(),
            this.backFace.init(),
            this.bottomFace.init()
        ]);        

    }

    // for calculating slopeCoefficient in Tofu !!!
    get depth() {

        return this._depth * this.scale[2];

    }

    // for calculating slopeCoefficient in Tofu !!!
    get height() {

        return this._height * this.scale[1];

    }

    update() {

        const width = this._width * this.scale[0];
        const height = this._height * this.scale[1];
        const depth = this._depth * this.scale[2];

        // update slope
        const slopeHeight = Math.sqrt(depth * depth + height * height);
        this.slope.setScaleWithTexUpdate([this.scale[0], slopeHeight / this._slopeHeight, 1])
            .setRotation([- Math.atan(depth / height), 0, 0]);        

        // update faces
        this.leftFace.setScaleWithTexUpdate([this.scale[2], this.scale[1], 1])
            .setPosition([width * .5, 0, 0]);
        this.rightFace.setScaleWithTexUpdate([this.scale[2], this.scale[1], 1])
            .setPosition([- width * .5, 0, 0]);
        this.backFace.setScaleWithTexUpdate([this.scale[0], this.scale[1], 1])
            .setPosition([0, 0, - depth * .5]);
        this.bottomFace.setScaleWithTexUpdate([this.scale[0], this.scale[2], 1])
            .setPosition([0, - height * .5, 0]);

    }

    addRapierInstances(needClear = true) {

        if (needClear) this.clearRapierInstances();

        let { physics: { mass = 0, restitution = 0, friction = 0 } = {} } = this.specs;
        mass /= 5;

        this.slope.mesh.userData.physics = { mass, restitution, friction, manuallyLoad: true };
        this.backFace.mesh.userData.physics = { mass, restitution, friction, manuallyLoad: true };
        this.bottomFace.mesh.userData.physics = { mass, restitution, friction, manuallyLoad: true };
        this.leftFace.mesh.userData.physics = { mass, restitution, friction, manuallyLoad: true };
        this.rightFace.mesh.userData.physics = { mass, restitution, friction, manuallyLoad: true };

        this.rapierInstances.push(this.slope.mesh, this.bottomFace.mesh, this.backFace.mesh, this.leftFace.mesh, this.rightFace.mesh);

    }

}

export { Slope };