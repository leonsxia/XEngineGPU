import { Vector3 } from 'three';
import { OBB } from 'three/addons/math/OBB.js';
import { Plane } from '../../Models';

class OBBPlane extends Plane {

    size;
    isOBB = true;

    constructor(specs) {
        super(specs);

        const { width, height } = specs;

        // setup OBB on geometry level
        this.size = new Vector3( width, height, 0);
        this.geometry.userData.obb = new OBB();
        this.geometry.userData.obb.halfSize.copy(this.size).multiplyScalar(.5);

        // bounding volume on object level (this will reflect the current world transform)
        this.mesh.userData.obb = new OBB();

    }

    get obb() {

        return this.mesh.userData.obb;

    }

    get layers() {

        return this.mesh.layers;
        
    }

    setLayer(layer) {

        this.mesh.layers.enable(layer);
        
    }

    // update OBB
    updateOBB(needUpdateMatrixWorld = true) {

        if (needUpdateMatrixWorld) {

            this.mesh.updateWorldMatrix(true, false);

        }

        const { matrixWorld, geometry: { userData } } = this.mesh;

        this.mesh.userData.obb.copy( userData.obb );
        this.mesh.userData.obb.applyMatrix4( matrixWorld );

        return this;
        
    }

    update(needToUpdateOBB = true) {

        super.updateTexScale();

        if (needToUpdateOBB) {

            this.updateOBB();

        }

    }

}

export { OBBPlane };