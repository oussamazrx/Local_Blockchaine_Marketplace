const LocalMarketplace = artifacts.require("LocalMarketplace");

module.exports = function (deployer) {
  deployer.deploy(LocalMarketplace);
};