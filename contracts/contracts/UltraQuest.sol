// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract UltraQuest {
  struct Quest { address creator; string title; string description; uint256 rewardEach; uint256 maxWinners; uint256 winners; uint256 endsAt; bool active; }
  Quest[] public quests;
  mapping(uint256 => mapping(address => bool)) public approved;
  mapping(uint256 => mapping(address => bool)) public completed;
  address public admin;
  event QuestCreated(uint256 indexed id, string title, uint256 reward);
  event Approved(uint256 indexed id, address user);
  event QuestCompleted(uint256 indexed id, address user);
  constructor() { admin = msg.sender; }
  function createQuest(string calldata title, string calldata description, uint256 maxWinners, uint256 duration) external payable returns (uint256) {
    require(msg.value > 0 && maxWinners > 0);
    uint256 id = quests.length;
    quests.push(Quest(msg.sender, title, description, msg.value / maxWinners, maxWinners, 0, block.timestamp + duration, true));
    emit QuestCreated(id, title, msg.value / maxWinners); return id;
  }
  function approve(uint256 id, address user) external {
    Quest storage q = quests[id];
    require(msg.sender == q.creator || msg.sender == admin);
    require(q.active && !approved[id][user] && q.winners < q.maxWinners);
    approved[id][user] = true; emit Approved(id, user);
  }
  function claim(uint256 id) external {
    Quest storage q = quests[id];
    require(approved[id][msg.sender] && !completed[id][msg.sender] && q.active && q.winners < q.maxWinners);
    completed[id][msg.sender] = true; q.winners++;
    if (q.winners >= q.maxWinners) q.active = false;
    payable(msg.sender).transfer(q.rewardEach); emit QuestCompleted(id, msg.sender);
  }
  function totalQuests() external view returns (uint256) { return quests.length; }
  function getQuest(uint256 id) external view returns (Quest memory) { return quests[id]; }
}