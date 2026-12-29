// Example of a single, pure rule shared by a local web page and Node.
(function(root){
  function check(load,cap) {
    if(![load,cap].every(Number.isFinite)) throw TypeError('expected numeric values')
    const spare=cap-load
    return {spare,pass:spare>=0}
  }
  if(typeof module!=='undefined' && module.exports) module.exports={check}
  else root.FieldModel={check}
})(globalThis)
